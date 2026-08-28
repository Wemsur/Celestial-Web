/**
 * 当前操作系统识别
 *
 * 只用于「给访客默认推荐哪个安装包」，判断错了也不影响使用：
 * 下载区永远保留「其他平台」入口。
 */

export type Platform = 'windows' | 'macos' | 'linux' | 'unknown'

export interface PlatformInfo {
  id: Platform
  /** 展示名，如 Windows */
  name: string
  /** 副标题，如 10 / 11 · x64 */
  hint: string
}

const INFO: Record<Platform, PlatformInfo> = {
  windows: { id: 'windows', name: 'Windows', hint: '10 / 11 · x64' },
  macos: { id: 'macos', name: 'macOS', hint: 'Apple Silicon / Intel' },
  linux: { id: 'linux', name: 'Linux', hint: 'x64 · AppImage' },
  unknown: { id: 'unknown', name: '选择平台', hint: '查看全部安装包' },
}

/**
 * 优先用 userAgentAgentData（现代浏览器给出的结构化平台名），
 * 回退到 userAgent 字符串匹配。
 *
 * 注意 Android 也含 "linux"，所以先排除移动端关键字，
 * 免得手机访客被推荐 AppImage。
 */
export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'unknown'

  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  const hinted = nav.userAgentData?.platform?.toLowerCase() ?? ''
  if (hinted.includes('win')) return 'windows'
  if (hinted.includes('mac')) return 'macos'
  if (hinted.includes('linux') || hinted.includes('chrome os')) return 'linux'

  const ua = navigator.userAgent.toLowerCase()
  if (/android|iphone|ipad|ipod/.test(ua)) return 'unknown'
  if (ua.includes('windows')) return 'windows'
  if (ua.includes('mac os') || ua.includes('macintosh')) return 'macos'
  if (ua.includes('linux') || ua.includes('x11') || ua.includes('cros')) return 'linux'

  return 'unknown'
}

export function platformInfo(id: Platform): PlatformInfo {
  return INFO[id]
}
