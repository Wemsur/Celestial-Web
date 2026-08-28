<script setup lang="ts">
import { computed } from 'vue'

import BrandIcon from '@/components/BrandIcon.vue'
import { type BrandIconName } from '@/lib/brand-icons'
import { RELEASES_PAGE, useRelease } from '@/lib/release'
import { narrow } from '@/lib/viewport'

/**
 * 主下载按钮
 *
 * 首屏与最后一屏共用这一个，所以两处天然一致 —— 从前是最后一屏里的一段模板，
 * 首屏也要一个时抽出来的。**只给当前系统那一个安装包**，图标跟着系统换；
 * 其余格式与平台由最后一屏的次级入口收拢，这里不重复。
 *
 * 这是真链接，不是复刻件，可以点。
 *
 * `useRelease()` 是模块级单例（内部 `started` 守卫），多处调用只会拉一次 release。
 */
const props = withDefaults(defineProps<{ elevated?: boolean }>(), { elevated: false })

const { info, version, primary, loading } = useRelease()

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

const sz = computed(() =>
  narrow.value
    ? { box: 'gap-2.5 px-6 py-3.5', main: 'text-[1.0625rem]' }
    : { box: 'gap-3 px-8 py-4', main: 'text-[1.125rem]' },
)

/**
 * `elevated` 给首屏用：那里按钮浮在主图上面，`--shadow-button` 那种界面级的
 * 1px 投影在照片上等于没有，读不出前后关系。所以换成一层真正的落影。
 * 纯深色、不带品牌色光晕 —— 发光会立刻显得廉价，而这里要的只是「它在图前面」。
 * 最后一屏仍用启动器原本的 `--shadow-button`：那里按钮就在页面平面上。
 */
const shadow = computed(() =>
  props.elevated
    ? '0 1.25rem 2.5rem rgb(0 0 0 / 0.45), 0 0.375rem 0.75rem rgb(0 0 0 / 0.3)'
    : 'var(--shadow-button)',
)
</script>

<template>
  <a
    class="flex items-center rounded-xl no-underline"
    :class="[sz.box]"
    :href="primary?.url ?? RELEASES_PAGE"
    target="_blank"
    rel="noreferrer noopener"
    :style="{
      background: 'var(--color-brand)',
      color: 'var(--color-accent-contrast)',
      boxShadow: shadow,
    }"
  >
    <BrandIcon :name="osIcon" style="font-size: 1.5rem" />
    <span class="flex flex-col items-start leading-tight">
      <span class="font-semibold" :class="sz.main">
        {{ info.id === 'unknown' ? '查看全部安装包' : `下载 ${info.name} 版` }}
      </span>
      <span class="text-[0.8125rem] font-medium opacity-70">
        <template v-if="primary">
          {{ version ? `v${version}` : '最新版' }} · {{ primary.size }} · {{ info.hint }}
        </template>
        <template v-else-if="loading">正在读取最新发布…</template>
        <template v-else>前往 git.gay 发布页</template>
      </span>
    </span>
  </a>
</template>
