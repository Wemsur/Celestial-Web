/**
 * git.gay 最新 release
 *
 * 发布渠道与启动器自身的更新检查完全一致，见
 * CelestialLauncher/apps/app-frontend/src/helpers/update.ts
 * （同一个 Forgejo 仓库 celestial-launcher/Celestial）。
 *
 * 站点是纯静态的，所以直接在浏览器里请求 Forgejo 的公开 API。
 * 该接口返回 `Access-Control-Allow-Origin: *`，无需代理。
 * 请求失败时全部回退到 releases 页面，下载入口永远不会变成死链。
 */

import { computed, ref } from 'vue'

import { detectPlatform, platformInfo, type Platform } from '@/lib/platform'

const OWNER = 'celestial-launcher'
const REPO = 'Celestial'

export const RELEASES_PAGE = `https://git.gay/${OWNER}/${REPO}/releases`
export const GITHUB_REPO = 'https://github.com/Wemsur/Celestial-Launcher'
export const BILIBILI_VIDEO = 'https://www.bilibili.com/video/BV1K3MZ68Ehs'
/** 上游 Modrinth App 官网：本站只讲差异项，其余特性交给上游自己介绍。 */
export const MODRINTH_APP = 'https://modrinth.com/app'

interface ReleaseAsset {
  name: string
  browser_download_url: string
  size: number
}

interface Release {
  tag_name: string
  draft: boolean
  prerelease: boolean
  assets: ReleaseAsset[]
}

export interface Download {
  /** 展示用文件名 */
  filename: string
  url: string
  /** 已格式化的体积，如 "22.7 MB" */
  size: string
}

/**
 * 各平台认可的安装包后缀，按推荐顺序排列。
 * Windows 优先给安装器（.exe）而不是 .msi —— 与启动器 selectAsset 的偏好一致。
 */
const EXTENSIONS: Record<Exclude<Platform, 'unknown'>, string[]> = {
  windows: ['-setup.exe', '.exe', '.msi'],
  macos: ['.dmg', '.app.tar.gz'],
  linux: ['.appimage', '.deb', '.rpm'],
}

function formatSize(bytes: number): string {
  const mb = bytes / 1024 / 1024
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`
}

function pickAsset(assets: ReleaseAsset[], platform: Platform): ReleaseAsset | null {
  if (platform === 'unknown') return null
  for (const ext of EXTENSIONS[platform]) {
    const hit = assets.find((a) => a.name.toLowerCase().endsWith(ext))
    if (hit) return hit
  }
  return null
}

const platform = ref<Platform>('unknown')
const version = ref<string | null>(null)
const assets = ref<ReleaseAsset[]>([])
const loading = ref(false)
const failed = ref(false)
let started = false

/** 当前系统的推荐下载；拿不到具体安装包时退回 releases 页面。 */
const primary = computed<Download | null>(() => {
  const asset = pickAsset(assets.value, platform.value)
  if (!asset) return null
  return {
    filename: asset.name,
    url: asset.browser_download_url,
    size: formatSize(asset.size),
  }
})

/** 同一平台下的其他包格式（Linux 的 deb / rpm、Windows 的 msi 等）。 */
const alternates = computed<Download[]>(() => {
  const main = primary.value
  if (!main || platform.value === 'unknown') return []
  return assets.value
    .filter((a) => {
      if (a.name === main.filename) return false
      const lower = a.name.toLowerCase()
      return EXTENSIONS[platform.value as Exclude<Platform, 'unknown'>].some((ext) =>
        lower.endsWith(ext),
      )
    })
    .map((a) => ({
      filename: a.name,
      url: a.browser_download_url,
      size: formatSize(a.size),
    }))
})

async function load(): Promise<void> {
  loading.value = true
  failed.value = false
  try {
    const resp = await fetch(`https://git.gay/api/v1/repos/${OWNER}/${REPO}/releases/latest`, {
      headers: { Accept: 'application/json' },
    })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)

    const release: Release = await resp.json()
    if (release.draft || release.prerelease) throw new Error('latest release is not public')

    version.value = release.tag_name.replace(/^v/, '')
    assets.value = release.assets ?? []
  } catch (e) {
    failed.value = true
    console.warn('[celestial] 无法读取 git.gay 最新发布，下载入口回退到 releases 页面：', e)
  } finally {
    loading.value = false
  }
}

/**
 * 站点启动时调用一次。重复调用不会重复请求。
 */
export function useRelease() {
  if (!started) {
    started = true
    platform.value = detectPlatform()
    void load()
  }

  return {
    platform,
    info: computed(() => platformInfo(platform.value)),
    version,
    primary,
    alternates,
    loading,
    failed,
    /** 主下载按钮的落点：有具体安装包就直下，否则去 releases 页 */
    href: computed(() => primary.value?.url ?? RELEASES_PAGE),
  }
}
