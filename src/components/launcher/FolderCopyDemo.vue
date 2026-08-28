<script setup lang="ts">
import { computed } from 'vue'

import { mix, phase, round, smooth } from '@/lib/ease'

/**
 * 「文件夹即真相」演示
 *
 * 资源管理器里的一次复制：26.2 → Ctrl+C → 多出一个 26.2 (1)。
 * 整条动画由滚动进度驱动，进度回退动画就回退。
 *
 *   0.00→0.12 文件夹 26.2 浮现
 *   0.18→0.30 选中态 + Ctrl+C 按键提示浮现
 *   0.42→0.62 26.2 (1) 从原文件夹右侧生长出来
 *   0.72→0.86 按键提示淡出
 *
 * 按键提示是「为什么多出来一个」的解释，所以它要一直留到复制真的长完
 * （0.62）之后才淡出，而不是像原来那样在 0.46 就先走。
 */
const props = defineProps<{ p: number }>()

const folder1 = computed(() => smooth(phase(props.p, 0, 0.12)))
const select = computed(() => smooth(phase(props.p, 0.18, 0.3)))
const keys = computed(() => smooth(phase(props.p, 0.18, 0.3)) - smooth(phase(props.p, 0.72, 0.86)))
const folder2 = computed(() => smooth(phase(props.p, 0.42, 0.62)))

function tileStyle(v: number) {
  return {
    opacity: String(round(v)),
    transform: `translate3d(0, ${round(mix(0.9, 0, v), 3)}rem, 0) scale(${round(mix(0.9, 1, v), 4)})`,
  }
}

const tile1 = computed(() => tileStyle(folder1.value))
const tile2 = computed(() => tileStyle(folder2.value))

const selectStyle = computed(() => ({ opacity: String(round(select.value * (1 - folder2.value * 0.85))) }))

const keysStyle = computed(() => ({
  opacity: String(round(keys.value)),
  transform: `translate3d(0, ${round(mix(0.5, 0, keys.value), 3)}rem, 0)`,
}))

/** 第二个文件夹占位宽度随进度展开，避免第一个文件夹被推着走 */
const slotStyle = computed(() => ({ width: `${round(mix(0, 7.5, folder2.value), 3)}rem` }))
</script>

<template>
  <div class="replica scroll-driven select-none" style="width: 26rem" aria-hidden="true">
    <!-- 路径栏：说明这就是磁盘上的真实目录 -->
    <div
      class="flex h-9 items-center gap-2 rounded-xl border border-solid border-surface-5 bg-surface-2 px-3 text-sm text-secondary"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 1rem; height: 1rem">
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </svg>
      <span class="truncate">D:\Games\Minecraft\instances</span>
    </div>

    <!-- 文件夹网格 -->
    <div class="mt-3 flex items-start gap-1">
      <!-- 原文件夹 -->
      <div class="scroll-driven relative flex flex-col items-center gap-2 rounded-xl p-3" style="width: 7.5rem" :style="tile1">
        <div
          class="scroll-driven absolute inset-0 rounded-xl border border-solid"
          :style="{ ...selectStyle, borderColor: 'var(--color-brand)', background: 'var(--color-brand-highlight)' }"
        />
        <svg viewBox="0 0 48 48" style="width: 3.5rem; height: 3.5rem; position: relative">
          <path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v3H4z" fill="#c9932f" />
          <path d="M4 15h40a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e9b845" />
        </svg>
        <span class="relative text-sm text-contrast">26.2</span>
      </div>

      <!-- 复制出的文件夹：占位宽度与内容都跟着进度长出来 -->
      <div class="scroll-driven overflow-hidden" :style="slotStyle">
        <div class="scroll-driven flex flex-col items-center gap-2 p-3" style="width: 7.5rem" :style="tile2">
          <svg viewBox="0 0 48 48" style="width: 3.5rem; height: 3.5rem">
            <path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v3H4z" fill="#c9932f" />
            <path d="M4 15h40a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e9b845" />
          </svg>
          <span class="whitespace-nowrap text-sm text-contrast">26.2 (1)</span>
        </div>
      </div>
    </div>

    <!-- Ctrl+C 按键提示 -->
    <div class="scroll-driven mt-2 flex items-center gap-1.5" :style="keysStyle">
      <kbd
        class="inline-flex h-7 items-center rounded-lg border border-solid border-surface-5 bg-surface-4 px-2 text-xs font-semibold text-contrast"
        style="box-shadow: var(--shadow-button); font-family: inherit"
      >
        Ctrl
      </kbd>
      <span class="text-xs text-secondary">+</span>
      <kbd
        class="inline-flex h-7 items-center rounded-lg border border-solid border-surface-5 bg-surface-4 px-2 text-xs font-semibold text-contrast"
        style="box-shadow: var(--shadow-button); font-family: inherit"
      >
        C
      </kbd>
      <span class="ml-1 text-xs text-secondary">复制粘贴，就多了一个实例</span>
    </div>
  </div>
</template>
