<script setup lang="ts">
import { computed, ref } from 'vue'

import { clamp01 } from '@/lib/ease'
import { useProgressDrag } from '@/composables/useProgressDrag'

/**
 * 「自定义颜色」色相条复刻件
 *
 * 逐类名复刻 CelestialLauncher/apps/app-frontend/src/components/ui/settings/
 * display/AppearanceSettings.vue 的 `#before-advanced` 区块（含其 scoped 样式里
 * 的轨道渐变与 thumb 描边），因此外观与启动器设置页完全一致。
 *
 * 这是唯一一个允许用手拖的复刻件（见 main.css 的 `.replica-drag`）。
 * 拖动**不改这个 `<input>` 的值** —— 它仍然是 `readonly`、仍然由 `hue` 决定 ——
 * 拖动只是把页面滚到对应的进度上，色相再照常由进度算出来。
 * 所以「复刻件不是真控件」这条没有被破坏：拖的是滚动条，不是滑块。
 */
const props = defineProps<{
  /** 0–360 */
  hue: number
  /** 当前 section 进度，拖动时要用 */
  p?: number
  /** 轨道位置（0→1，对应色相 0→360）→ section 进度。给了才可拖。 */
  toProgress?: (fraction: number) => number
}>()

/** `::-webkit-slider-thumb` 的宽度，与下面的 scoped 样式必须一致。 */
const THUMB_PX = 18

const track = ref<HTMLElement | null>(null)
const draggable = computed(() => typeof props.toProgress === 'function')

useProgressDrag(track, {
  progress: () => props.p ?? 0,
  toProgress: (f) => {
    const map = props.toProgress
    const node = track.value
    if (!map || !node) return f.startP
    // thumb 有宽度，轨道两端各有半个 thumb 的死区；这里换算成「轨道比例」。
    // 用布局宽度（offsetWidth）而不是屏幕宽度，thumb 的 18px 也是布局尺寸 ——
    // 外层那层 scale(2.6) 把两者同比放大，比值不变。
    const w = node.offsetWidth
    const inset = w > 0 ? THUMB_PX / w : 0
    const usable = Math.max(1 - inset, 1e-6)
    return map(clamp01((f.fx - inset / 2) / usable))
  },
})
</script>

<template>
  <section
    class="replica scroll-driven border-0 border-t border-solid border-divider pt-6"
    aria-hidden="true"
    style="width: 34rem"
  >
    <div>
      <h2 class="m-0 text-lg font-semibold text-contrast">自定义颜色</h2>
      <p class="m-0 mt-1">在支持自定义颜色的主题下自定义主题色</p>
    </div>
    <div
      ref="track"
      class="relative mt-2 h-4 w-full select-none"
      :class="{ 'replica-drag': draggable }"
      style="height: 10px"
    >
      <input
        class="hue-range h-5 w-full cursor-pointer appearance-none rounded-full bg-transparent"
        type="range"
        min="0"
        max="360"
        :value="hue"
        readonly
        tabindex="-1"
      />
    </div>
  </section>
</template>

<style scoped>
/* 轨道与 thumb 的尺寸、渐变、描边均取自启动器源文件，未作改动 */
.hue-range::-webkit-slider-runnable-track {
  height: 16px;
  border-radius: 9999px;
  background: linear-gradient(
    to right,
    hsl(0, 100%, 50%),
    hsl(60, 100%, 50%),
    hsl(120, 100%, 50%),
    hsl(180, 100%, 50%),
    hsl(240, 100%, 50%),
    hsl(300, 100%, 50%),
    hsl(360, 100%, 50%)
  );
}

.hue-range::-moz-range-track {
  height: 6px;
  border-radius: 9999px;
  background: linear-gradient(
    to right,
    hsl(0, 100%, 50%),
    hsl(60, 100%, 50%),
    hsl(120, 100%, 50%),
    hsl(180, 100%, 50%),
    hsl(240, 100%, 50%),
    hsl(300, 100%, 50%),
    hsl(360, 100%, 50%)
  );
}

.hue-range::-webkit-slider-thumb {
  appearance: none;
  width: 18px;
  height: 18px;
  margin-top: -1px;
  border-radius: 9999px;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 2px rgb(0 0 0 / 0.45);
  cursor: pointer;
}

.hue-range::-moz-range-thumb {
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 2px rgb(0 0 0 / 0.45);
  cursor: pointer;
}
</style>
