<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, type CSSProperties } from 'vue'

import BrandIcon from '@/components/BrandIcon.vue'
import logo from '@/assets/brand/celestial-colored.svg'
import { type BrandIconName } from '@/lib/brand-icons'
import { clamp01, round, smooth } from '@/lib/ease'
import { observeScrollY } from '@/lib/scroll'
import { BILIBILI_VIDEO, GITHUB_REPO, useRelease } from '@/lib/release'

/**
 * 顶栏
 *
 * 首屏（未滚动）时完全不显示，向下滚动过程中渐渐出现 ——
 * 和站内其他动画一样，它的透明度也是滚动量的纯函数，没有时间参与。
 *
 * 出现区间用视口高度的比例表示（0.35vh → 0.85vh），
 * 所以窗口大小改变时「滚过第一屏的多少才出现」保持一致。
 */
const FADE_IN_FROM = 0.35
const FADE_IN_TO = 0.85

const { info, href, primary, version } = useRelease()

const scrollY = ref(0)
const viewport = ref(1)
let stop: (() => void) | null = null

onMounted(() => {
  stop = observeScrollY((y, vh) => {
    scrollY.value = y
    viewport.value = vh || 1
  })
})

onBeforeUnmount(() => {
  stop?.()
  stop = null
})

const shown = computed(() => {
  const ratio = scrollY.value / viewport.value
  return smooth(clamp01((ratio - FADE_IN_FROM) / (FADE_IN_TO - FADE_IN_FROM)))
})

const style = computed<CSSProperties>(() => ({
  opacity: String(round(shown.value)),
  transform: `translate3d(0, ${round(-2.5 * (1 - shown.value))}rem, 0)`,
  // 完全透明时不该挡住下面的内容
  pointerEvents: shown.value < 0.5 ? 'none' : 'auto',
}))

const osIcon = computed<BrandIconName>(() => {
  switch (info.value.id) {
    case 'macos':
      return 'apple'
    case 'linux':
      return 'linux'
    default:
      return 'windows'
  }
})

/** 有具体安装包时按钮写「下载 Windows 版」，否则退回中性文案。 */
const downloadLabel = computed(() =>
  info.value.id === 'unknown' ? '下载' : `下载 ${info.value.name} 版`,
)

const downloadTitle = computed(() =>
  primary.value
    ? `${primary.value.filename} · ${primary.value.size}`
    : '前往 git.gay 发布页选择安装包',
)
</script>

<template>
  <header class="topbar" :style="style">
    <div class="topbar-inner">
      <a class="brand" :href="GITHUB_REPO" target="_blank" rel="noreferrer noopener">
        <img :src="logo" alt="" draggable="false" />
        <span>Celestial</span>
      </a>

      <nav class="links">
        <a
          class="link"
          :href="BILIBILI_VIDEO"
          target="_blank"
          rel="noreferrer noopener"
          title="在 Bilibili 观看宣传片"
        >
          <BrandIcon name="bilibili" />
          <span>Bilibili</span>
        </a>

        <a
          class="link"
          :href="GITHUB_REPO"
          target="_blank"
          rel="noreferrer noopener"
          title="在 GitHub 查看源码"
        >
          <BrandIcon name="github" />
          <span>GitHub</span>
        </a>

        <a
          class="download"
          :href="href"
          :title="downloadTitle"
          target="_blank"
          rel="noreferrer noopener"
        >
          <BrandIcon :name="osIcon" />
          <span>{{ downloadLabel }}</span>
          <span v-if="version" class="version">{{ version }}</span>
        </a>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
  height: 3.5rem;
  /* 不透明度由滚动量直接写入，不能有时间过渡 */
  transition: none;
  will-change: opacity, transform;
  background: rgb(26 26 26 / 0.82);
  backdrop-filter: blur(0.75rem);
  border-bottom: 1px solid var(--surface-4);
}

.topbar-inner {
  height: 100%;
  max-width: 100rem;
  margin: 0 auto;
  padding: 0 3rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  text-decoration: none;
  color: var(--color-text-primary);
  font-size: 1.0625rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.brand img {
  width: 1.5rem;
  height: 1.5rem;
  display: block;
}

.links {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4375rem 0.75rem;
  border-radius: 0.625rem;
  text-decoration: none;
  color: var(--color-text-tertiary);
  font-size: 0.9375rem;
  font-weight: 500;
}

.link :deep(.brand-icon) {
  font-size: 1.0625rem;
}

.link:hover {
  color: var(--color-text-primary);
  background: var(--surface-4);
}

.download {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: 0.5rem;
  padding: 0.4375rem 0.9375rem;
  border-radius: 0.625rem;
  text-decoration: none;
  background: var(--color-brand);
  color: var(--color-accent-contrast);
  font-size: 0.9375rem;
  font-weight: 600;
  box-shadow: var(--shadow-button);
}

.download :deep(.brand-icon) {
  font-size: 1.0625rem;
}

.download:hover {
  filter: brightness(1.08);
}

.version {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  opacity: 0.65;
}

/* ── 窄版 ──────────────────────────────────────────────────────────────
   这条查询与 src/lib/viewport.ts 的 NARROW_QUERY 一致。
   竖屏一行放不下三个带文字的入口，所以 Bilibili / GitHub 只留图标
   （title 属性仍然说明它们是什么），下载按钮保留文字 —— 它是这一栏的目的。 */
@media (max-width: 900px) and (orientation: portrait) {
  .topbar {
    height: 3.25rem;
  }

  .topbar-inner {
    padding: 0 1rem;
    gap: 0.75rem;
  }

  .brand span {
    display: none;
  }

  .link span {
    display: none;
  }

  .link {
    padding: 0.4375rem 0.5rem;
  }

  .version {
    display: none;
  }
}

/* 触屏没有 hover 态：不加这层保护，手机上点一下就会「卡」在 hover 样式里，
   直到点别处才恢复。 */
@media (hover: none) {
  .link:hover {
    color: var(--color-text-tertiary);
    background: none;
  }

  .download:hover {
    filter: none;
  }
}
</style>
