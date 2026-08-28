/**
 * 站点外壳用的图标（操作系统标志、外链平台标志）。
 *
 * windows / apple / linux / github 逐字复制自
 * CelestialLauncher/packages/assets/external/*.svg，
 * arrow-down 来自 packages/assets/icons/arrow-down.svg；
 * bilibili 上游没有，按官方标志比例补的一枚。
 *
 * 以 ?raw 形式内联而不是用 <img>，是为了保留 fill="currentColor"，
 * 让图标跟着文字颜色走。
 */

import appleSvg from '@/assets/icons/apple.svg?raw'
import arrowDownSvg from '@/assets/icons/arrow-down.svg?raw'
import bilibiliSvg from '@/assets/icons/bilibili.svg?raw'
import githubSvg from '@/assets/icons/github.svg?raw'
import linuxSvg from '@/assets/icons/linux.svg?raw'
import windowsSvg from '@/assets/icons/windows.svg?raw'

export type BrandIconName = 'windows' | 'apple' | 'linux' | 'github' | 'bilibili' | 'arrow-down'

export const BRAND_ICONS: Record<BrandIconName, string> = {
  windows: windowsSvg,
  apple: appleSvg,
  linux: linuxSvg,
  github: githubSvg,
  bilibili: bilibiliSvg,
  'arrow-down': arrowDownSvg,
}
