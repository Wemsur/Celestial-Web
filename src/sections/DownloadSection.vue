<script setup lang="ts">
import BrandIcon from '@/components/BrandIcon.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import logo from '@/assets/brand/celestial-colored.svg'
import modrinthLogo from '@/assets/brand/modrinth.svg'
import { type BrandIconName } from '@/lib/brand-icons'
import { computed } from 'vue'
import { BILIBILI_VIDEO, GITHUB_REPO, MODRINTH_APP, RELEASES_PAGE, useRelease } from '@/lib/release'

/**
 * 下载
 *
 * 最后一屏：渐显之后不再渐隐（noExit），因为它是页面终点。
 * 这一屏里的按钮是真的链接，不属于「复刻件」，所以可以点击。
 *
 * 安装包直接来自 git.gay 最新 release（与启动器自身的更新渠道同源），
 * 并且只推荐当前系统对应的那一个；其余格式与平台收进下方的次级入口。
 *
 * 本站通篇只讲 Celestial 相对上游的差异项，所以这里额外给一个
 * Modrinth App 官网入口 —— 其余共有特性由上游自己介绍，不重复搬运。
 */
const { info, version, primary, alternates, loading, failed } = useRelease()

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

/** 各系统各自的安装注意事项，只显示当前系统那一条组。 */
const CAVEATS: Record<string, string[]> = {
  windows: [
    'Windows 版未做代码签名，SmartScreen 可能提示「未知发布者」——选择「更多信息 › 仍要运行」即可。',
  ],
  macos: ['macOS 版未做公证，首次打开需在「系统设置 › 隐私与安全性」里手动允许。'],
  linux: ['Linux 下自动更新改为提示，实际更新交给你的软件包管理器。'],
  unknown: [
    'Windows 版未做代码签名，macOS 版未做公证，首次运行需要手动允许。',
    'Linux 下自动更新改为提示，实际更新交给你的软件包管理器。',
  ],
}

const caveats = computed(() => CAVEATS[info.value.id] ?? CAVEATS.unknown)
</script>

<template>
  <Stage :length="360" v-slot="{ p }">
    <div class="absolute inset-0 flex flex-col items-center justify-center">
      <Reveal :p="p" :in-end="0.24" no-exit :distance="2">
        <div class="flex flex-col items-center">
          <img :src="logo" alt="" style="width: 4.5rem; height: 4.5rem" draggable="false" />

          <h2
            class="m-0 mt-7 text-center font-semibold text-contrast"
            style="font-size: 3.25rem; line-height: 1.1; letter-spacing: -0.02em"
          >
            下载 Celestial Launcher
          </h2>
          <p class="m-0 mt-4 max-w-[38rem] text-center text-[1.0625rem] leading-[1.7] text-primary">
            免费、开源，基于 Modrinth App。安装包发布在 git.gay，与启动器内的自动更新同源。
          </p>

          <!-- 主按钮：只给当前系统 -->
          <a
            class="mt-10 flex items-center gap-3 rounded-xl px-8 py-4 no-underline"
            :href="primary?.url ?? RELEASES_PAGE"
            target="_blank"
            rel="noreferrer noopener"
            style="background: var(--color-brand); color: var(--color-accent-contrast); box-shadow: var(--shadow-button)"
          >
            <BrandIcon :name="osIcon" style="font-size: 1.5rem" />
            <span class="flex flex-col items-start leading-tight">
              <span class="text-[1.125rem] font-semibold">
                {{ info.id === 'unknown' ? '查看全部安装包' : `下载 ${info.name} 版` }}
              </span>
              <span class="text-[0.8125rem] font-medium opacity-70">
                <template v-if="primary">
                  {{ version ? `v${version}` : '最新版' }} · {{ primary.size }} ·
                  {{ info.hint }}
                </template>
                <template v-else-if="loading">正在读取最新发布…</template>
                <template v-else>前往 git.gay 发布页</template>
              </span>
            </span>
          </a>

          <!-- 次级入口：同平台的其他格式 + 全部平台 -->
          <div class="mt-5 flex items-center gap-4 text-[0.8125rem]">
            <a
              v-for="alt in alternates"
              :key="alt.url"
              :href="alt.url"
              target="_blank"
              rel="noreferrer noopener"
              class="text-secondary underline"
              :title="`${alt.filename} · ${alt.size}`"
            >
              {{ alt.filename.split('.').pop()?.toUpperCase() }}
            </a>
            <a
              :href="RELEASES_PAGE"
              target="_blank"
              rel="noreferrer noopener"
              class="text-secondary underline"
            >
              其他平台与历史版本
            </a>
          </div>

          <!-- 上游：本站只讲差异项，其余特性去 Modrinth App 官网看 -->
          <a
            class="mt-7 flex items-center gap-2.5 rounded-xl border border-solid border-surface-5 px-6 py-3 text-[0.9375rem] font-medium text-contrast no-underline"
            :href="MODRINTH_APP"
            target="_blank"
            rel="noreferrer noopener"
            style="background: var(--surface-3)"
          >
            <img :src="modrinthLogo" alt="" style="width: 1.25rem; height: 1.25rem" draggable="false" />
            <span>在 Modrinth App 官网查看其他特性</span>
          </a>

          <p v-if="failed" class="m-0 mt-4 text-[0.8125rem] text-secondary">
            暂时读不到最新发布信息，上面的链接会带你到 git.gay 发布页。
          </p>

          <!-- 安装说明：小字 -->
          <ul class="m-0 mt-9 flex max-w-[46rem] list-none flex-col gap-1.5 p-0 text-center">
            <li v-for="c in caveats" :key="c" class="text-[0.8125rem] leading-[1.6] text-secondary">
              {{ c }}
            </li>
          </ul>

          <p class="m-0 mt-9 flex items-center gap-4 text-[0.8125rem] text-secondary">
            <a
              :href="GITHUB_REPO"
              target="_blank"
              rel="noreferrer noopener"
              class="flex items-center gap-1.5 text-secondary underline"
            >
              <BrandIcon name="github" />
              GitHub
            </a>
            <a
              :href="BILIBILI_VIDEO"
              target="_blank"
              rel="noreferrer noopener"
              class="flex items-center gap-1.5 text-secondary underline"
            >
              <BrandIcon name="bilibili" />
              宣传片
            </a>
            <span>基于 Modrinth App，遵循其开源许可</span>
          </p>
        </div>
      </Reveal>
    </div>
  </Stage>
</template>
