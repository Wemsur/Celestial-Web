<script setup lang="ts">
/**
 * 「自定义颜色」色相条复刻件
 *
 * 逐类名复刻 CelestialLauncher/apps/app-frontend/src/components/ui/settings/
 * display/AppearanceSettings.vue 的 `#before-advanced` 区块（含其 scoped 样式里
 * 的轨道渐变与 thumb 描边），因此外观与启动器设置页完全一致。
 */
defineProps<{
  /** 0–360 */
  hue: number
}>()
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
    <div class="relative mt-2 h-4 w-full select-none" style="height: 10px">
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
