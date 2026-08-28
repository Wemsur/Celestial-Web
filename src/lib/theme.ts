import { ref } from 'vue'

/**
 * 全站唯一的品牌色相来源。
 *
 * CSS 那边由 `--brand-hue` 驱动（见 styles/main.css 的 :root 与 @theme），
 * 但 WebGL 背景拿不到 CSS 变量 —— 它要的是具体的颜色字符串。
 * 每帧去 getComputedStyle(documentElement) 读一次会白白触发样式重算，
 * 所以这里放一个共享 ref：HueDriver 写，需要颜色值的地方读。
 *
 * 也就是说 `--brand-hue` 与这个 ref 是同一个值的两种表达，
 * 唯一的写入方是 HueDriver，不要在别处各写一份。
 */

/** 启动器的默认色相（apps/app-frontend/src/composables/use-theme.ts 里 hueValue 的默认值）。
 *  必须与 styles/main.css 的 :root { --brand-hue } 保持一致。 */
export const DEFAULT_BRAND_HUE = 38

export const brandHue = ref(DEFAULT_BRAND_HUE)

/** 供 HueDriver 调用；同时写 CSS 变量与这个 ref，两条通路不会走散。 */
export function setBrandHue(hue: number): void {
  brandHue.value = hue
  document.documentElement.style.setProperty('--brand-hue', String(hue))
}

/** 还原到 :root 的声明值。 */
export function resetBrandHue(): void {
  brandHue.value = DEFAULT_BRAND_HUE
  document.documentElement.style.removeProperty('--brand-hue')
}

/** 拼成 getShaderColorFromString 能解析的形式：它的 hsl 正则只吃整数与逗号写法。 */
export function hsl(hue: number, saturation: number, lightness: number): string {
  return `hsl(${Math.round(hue)}, ${Math.round(saturation)}%, ${Math.round(lightness)}%)`
}
