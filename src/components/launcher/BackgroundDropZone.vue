<script setup lang="ts">
/**
 * 「背景图片」拖放框复刻件
 *
 * 类名与结构取自 CelestialLauncher/apps/app-frontend/src/components/
 * BackgroundImageSettings.vue，文案取自其 zh-CN 词条
 * （app.appearance-settings.background-image.*）。
 */
withDefaults(
  defineProps<{
    /** 拖拽悬停高亮态，对应原件的 isHighlighted */
    highlighted?: boolean
    /** 预览图（原件里是刚拖入的图片，透明度 20%） */
    preview?: string
  }>(),
  { highlighted: false, preview: undefined },
)
</script>

<template>
  <div class="replica scroll-driven mt-6" style="width: 32rem" aria-hidden="true">
    <h2 class="m-0 text-lg font-semibold text-contrast">背景图片</h2>
    <p class="m-0 mb-3 mt-1">自定义 Celestial Launcher 的整体背景</p>

    <div
      class="relative box-border flex h-36 w-full items-center justify-center overflow-hidden rounded-[20px] border border-dashed"
      :class="
        highlighted
          ? 'border-brand bg-black/40'
          : 'border-surface-5 bg-surface-2'
      "
      :style="highlighted ? { borderColor: 'var(--color-brand)' } : undefined"
    >
      <div v-if="preview" class="pointer-events-none absolute inset-0 z-0 opacity-20">
        <img :src="preview" alt="" class="h-full w-full object-cover" />
      </div>

      <div class="relative z-10 flex select-none flex-col items-center gap-1">
        <p class="m-0 text-sm font-medium">
          <span v-if="highlighted" class="font-semibold" style="color: var(--color-brand)">
            拖放图片到这里...
          </span>
          <span v-else class="text-base font-semibold leading-6">
            拖放一张图片或点击来自定义应用背景。
          </span>
        </p>
        <p class="m-0 text-xs" style="color: var(--color-gray-500)">支持 JPG、PNG、WEBP 格式</p>
      </div>
    </div>
  </div>
</template>
