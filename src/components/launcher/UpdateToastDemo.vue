<script setup lang="ts">
import { computed } from 'vue'

import LauncherIcon from '@/components/launcher/LauncherIcon.vue'
import { mix, phase, round, smooth } from '@/lib/ease'

/**
 * 自更新通知演示
 *
 * 复刻 CelestialLauncher/packages/ui/src/components/nav/PopupNotificationPanel.vue
 * 的 standard 通知卡片（含 ProgressBar），文案取自 zh-CN 的
 * app.update-popup.* 与 App.vue 内联的 downloading / downloading.body 两条。
 *
 * 时间线：
 *   0.10→0.20 「正在下载」通知从右侧滑入
 *   0.22→0.60 进度 0 → 100%
 *   0.60→0.68 该通知向右滑出
 *   0.66→0.78 「下载完成」通知滑入，带「重新加载以更新 / 更新日志」两个按钮
 */
const props = defineProps<{ p: number }>()

const VERSION = '3.2.0'

/** 启动器的 popup-notifs 进出场都是 translateX(100%)，这里改由滚动进度驱动 */
function slide(v: number) {
  return `translate3d(${round(mix(110, 0, v), 2)}%, 0, 0) scale(${round(mix(0.86, 1, v), 4)})`
}

const downloadingIn = computed(() => smooth(phase(props.p, 0.1, 0.2)))
const downloadingOut = computed(() => smooth(phase(props.p, 0.6, 0.68)))
const doneIn = computed(() => smooth(phase(props.p, 0.66, 0.78)))

const progress = computed(() => smooth(phase(props.p, 0.22, 0.6)))

const downloadingStyle = computed(() => {
  const v = downloadingIn.value
  return {
    opacity: String(round(v * (1 - downloadingOut.value))),
    transform: `translate3d(${round(mix(110, 0, v) + mix(0, 110, downloadingOut.value), 2)}%, 0, 0) scale(${round(mix(0.86, 1, v), 4)})`,
  }
})

const doneStyle = computed(() => ({
  opacity: String(round(doneIn.value)),
  transform: slide(doneIn.value),
}))

const barStyle = computed(() => ({ width: `${round(progress.value * 100, 2)}%` }))
</script>

<template>
  <div class="replica scroll-driven relative" style="width: 27.5rem; height: 20rem" aria-hidden="true">
    <!-- 「正在下载 Celestial 更新…」 -->
    <div
      class="scroll-driven absolute left-0 top-0 flex w-full flex-col gap-3 overflow-hidden rounded-2xl border border-solid border-surface-5 bg-bg-raised p-4"
      style="box-shadow: 0 1.25rem 2.5rem rgb(0 0 0 / 0.45)"
      :style="downloadingStyle"
    >
      <div class="flex w-full flex-col gap-2">
        <div class="flex items-center justify-between gap-2.5">
          <div class="flex min-w-0 flex-1 items-center gap-2">
            <div class="flex items-center" style="color: var(--color-blue)">
              <LauncherIcon name="info" style="width: 1.25rem; height: 1.25rem" />
            </div>
            <div class="m-0 grow font-semibold text-contrast">正在下载Celestial更新…</div>
          </div>
          <div class="-m-1.5 -mx-2 inline-flex items-center justify-center text-secondary" style="width: 1.75rem; height: 1.75rem">
            <LauncherIcon name="x" style="width: 1rem; height: 1rem" />
          </div>
        </div>
        <span class="text-primary">Celestial Launcher v{{ VERSION }}</span>
      </div>

      <div class="flex h-2 w-full overflow-hidden rounded-full bg-bg-blue">
        <div class="scroll-driven rounded-full bg-blue" :style="barStyle" />
      </div>
    </div>

    <!-- 「下载完成」 -->
    <div
      class="scroll-driven absolute left-0 flex w-full flex-col gap-3 overflow-hidden rounded-2xl border border-solid border-surface-5 bg-bg-raised p-4"
      style="top: 0; box-shadow: 0 1.25rem 2.5rem rgb(0 0 0 / 0.45)"
      :style="doneStyle"
    >
      <div class="flex w-full flex-col gap-2">
        <div class="flex items-center justify-between gap-2.5">
          <div class="flex min-w-0 flex-1 items-center gap-2">
            <div class="flex items-center text-contrast">
              <LauncherIcon name="check-circle" style="width: 1.25rem; height: 1.25rem" />
            </div>
            <div class="m-0 grow font-semibold text-contrast">下载完成</div>
          </div>
          <div class="-m-1.5 -mx-2 inline-flex items-center justify-center text-secondary" style="width: 1.75rem; height: 1.75rem">
            <LauncherIcon name="x" style="width: 1rem; height: 1rem" />
          </div>
        </div>
        <span class="text-primary">
          Celestial Launcher v{{ VERSION }} 更新已下载完成！立即重启更新，或退出时自动安装。
        </span>
      </div>

      <div class="flex gap-1.5">
        <div
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-base font-semibold leading-5"
          style="background: var(--color-brand); color: var(--color-accent-contrast)"
        >
          <LauncherIcon name="refresh" style="width: 1.25rem; height: 1.25rem" />
          重新加载以更新
        </div>
        <div
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-surface-4 px-2.5 text-base font-semibold leading-5 text-contrast"
          style="box-shadow: var(--shadow-button)"
        >
          更新日志
        </div>
      </div>
    </div>
  </div>
</template>
