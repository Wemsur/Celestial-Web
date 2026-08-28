<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'

import AutoUpdateSection from '@/sections/AutoUpdateSection.vue'
import BackgroundSection from '@/sections/BackgroundSection.vue'
import ChineseSection from '@/sections/ChineseSection.vue'
import DownloadSection from '@/sections/DownloadSection.vue'
import FolderTruthSection from '@/sections/FolderTruthSection.vue'
import HeroSection from '@/sections/HeroSection.vue'
import LibrariesSection from '@/sections/LibrariesSection.vue'
import MigrationSection from '@/sections/MigrationSection.vue'
import NoAdsSection from '@/sections/NoAdsSection.vue'
import OfflineLoginSection from '@/sections/OfflineLoginSection.vue'
import ThemeColorSection from '@/sections/ThemeColorSection.vue'
import UpstreamSection from '@/sections/UpstreamSection.vue'
import ScrollHint from '@/components/ScrollHint.vue'
import SectionRail from '@/components/SectionRail.vue'
import TopBar from '@/components/TopBar.vue'
import FluidBackground from '@/components/FluidBackground.vue'
import { refreshProgress } from '@/lib/scroll'
import { narrow } from '@/lib/viewport'

/**
 * 页面顺序即宣传顺序：
 *   首屏 → 多版本库 → 兼容 .minecraft → 文件夹即真相 → 主题色
 *   → 自定义背景 → 离线登录 → 完整中文 → 无广告 → 自动更新 → 跟进上游 → 下载
 *
 * 每一节都是「高度 N×100vh 的 spacer + sticky 舞台」，
 * 所以内容被钉在屏幕上不随页面上移，动画进度 = 该节的滚动进度。
 */

/** 图片/字体加载完会改变文档高度，需要让所有 section 重算一次进度。 */
function onLoad() {
  refreshProgress()
}

onMounted(() => {
  window.addEventListener('load', onLoad)
  document.fonts?.ready.then(onLoad).catch(() => {})
  // 首屏图片解码完成前后各刷一次，避免初始进度算在旧高度上
  requestAnimationFrame(onLoad)
})

onBeforeUnmount(() => window.removeEventListener('load', onLoad))

/**
 * 宽版 ↔ 窄版切换会同时改掉根字号和每节的滚动行程，
 * 也就是整份文档的高度全变了。DOM 更新完必须重测一次，
 * 否则各节的进度还按旧高度算，画面会停在一个错的 p 上。
 */
watch(narrow, () => {
  nextTick(refreshProgress)
})
</script>

<template>
  <FluidBackground />

  <TopBar />

  <main>
    <HeroSection />
    <LibrariesSection />
    <MigrationSection />
    <FolderTruthSection />
    <ThemeColorSection />
    <BackgroundSection />
    <OfflineLoginSection />
    <ChineseSection />
    <NoAdsSection />
    <AutoUpdateSection />
    <UpstreamSection />
    <DownloadSection />
  </main>

  <SectionRail />
  <ScrollHint />
</template>
