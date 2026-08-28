<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import Cursor from '@/components/launcher/Cursor.vue'
import LauncherIcon from '@/components/launcher/LauncherIcon.vue'
import steveSkin from '@/assets/brand/steve.png'
import { mix, phase, round, smooth } from '@/lib/ease'

/**
 * 离线登录演示
 *
 * 右侧栏的 Accounts card 复刻自
 * CelestialLauncher/apps/app-frontend/src/components/ui/AccountsCard.vue
 * （展开态），弹窗复刻其内嵌的 NewModal「添加离线账户」。
 *
 * 时间线全部由滚动进度 p 驱动：
 *   0.16→0.30 光标移向「离线登录」  0.30→0.34 按下
 *   0.33→0.42 弹窗浮现              0.44→0.62 逐字输入 Celestial
 *   0.62→0.72 光标移向「添加」      0.72→0.76 按下
 *   0.75→0.82 弹窗收起              0.80→0.90 新账户出现在列表顶部并成为当前账户
 */
const props = defineProps<{ p: number }>()

const USERNAME = 'Celestial'

/** 与启动器 AccountsCard.getOfflineAvatarColor 完全同一套算法 */
function offlineAvatarColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return `hsl(${Math.abs(hash % 360)}, 60%, 45%)`
}

const root = ref<HTMLElement | null>(null)
const offlineBtn = ref<HTMLElement | null>(null)
const addBtn = ref<HTMLElement | null>(null)

interface Point {
  x: number
  y: number
}

const anchorOffline = ref<Point>({ x: 36, y: 21 })
const anchorAdd = ref<Point>({ x: 26, y: 20 })

/**
 * 取元素中心在 root 局部坐标系里的位置（rem）。
 *
 * 用 offsetLeft/offsetTop 累加而不是 getBoundingClientRect：
 * 本组件会被外层套上 scale() 与 rotateY()，而光标坐标是局部 rem，
 * 基于布局的偏移量不受这些变换影响。
 */
function centerOf(el: HTMLElement | null, rootEl: HTMLElement, rem: number): Point | null {
  if (!el) return null
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== rootEl) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  if (!node) return null
  return { x: (x + el.offsetWidth / 2) / rem, y: (y + el.offsetHeight / 2) / rem }
}

function measure() {
  if (!root.value) return
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const a = centerOf(offlineBtn.value, root.value, rem)
  const b = centerOf(addBtn.value, root.value, rem)
  if (a) anchorOffline.value = a
  if (b) anchorAdd.value = b
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure, { passive: true })
  // onMounted 那一次未必是最终布局：图标 SVG、Steve 头像、以及本机装了 Inter
  // 时的字体替换都可能在挂载之后才让盒子改尺寸。锚点一旦量错就永远错下去，
  // 光标会一直停在按钮旁边而不是按钮上，所以这里补两道网。
  document.fonts?.ready.then(measure).catch(() => {})
})
onBeforeUnmount(() => window.removeEventListener('resize', measure))

/**
 * 第二道网：光标要用到锚点的那一段开始之前，重测一次。
 *
 * 只在进入这段区间的那一帧触发（布尔值变化才回调），所以不会每帧都强制布局；
 * 而它能兜住 resize 与 fonts.ready 都盖不到的情况 ——
 * 比如版式在宽窄之间切换后 rem 变了、或者上游卡片里的图片刚解码完。
 */
watch(
  () => props.p > 0.1 && props.p < 0.8,
  (active) => {
    if (active) measure()
  },
)

/* ── 时间线 ───────────────────────────────────────────────────────────── */

const modalOpen = computed(() => smooth(phase(props.p, 0.33, 0.42)) - smooth(phase(props.p, 0.75, 0.82)))
const typed = computed(() => {
  const t = phase(props.p, 0.44, 0.62)
  return USERNAME.slice(0, Math.floor(t * (USERNAME.length + 0.999)))
})
const added = computed(() => smooth(phase(props.p, 0.8, 0.9)))
const selectedIsNew = computed(() => props.p > 0.86)

const cursor = computed(() => {
  const start = { x: anchorOffline.value.x + 6, y: anchorOffline.value.y + 7 }
  const toOffline = smooth(phase(props.p, 0.16, 0.3))
  const toAdd = smooth(phase(props.p, 0.62, 0.72))

  const a = { x: mix(start.x, anchorOffline.value.x, toOffline), y: mix(start.y, anchorOffline.value.y, toOffline) }
  const x = mix(a.x, anchorAdd.value.x, toAdd)
  const y = mix(a.y, anchorAdd.value.y, toAdd)

  const press1 = phase(props.p, 0.3, 0.335)
  const press2 = phase(props.p, 0.72, 0.755)
  const pressed = Math.max(press1 < 1 ? press1 : 1 - phase(props.p, 0.335, 0.36), 0)
  const pressed2 = Math.max(press2 < 1 ? press2 : 1 - phase(props.p, 0.755, 0.78), 0)

  return {
    x,
    y,
    pressed: Math.max(pressed, pressed2),
    opacity: smooth(phase(props.p, 0.12, 0.18)) * (1 - smooth(phase(props.p, 0.9, 0.96))),
  }
})

const ripple = computed(() => {
  const r1 = phase(props.p, 0.31, 0.42)
  const r2 = phase(props.p, 0.73, 0.84)
  if (r1 > 0 && r1 < 1) return r1
  if (r2 > 0 && r2 < 1) return r2
  return 0
})

/* ── 派生样式 ─────────────────────────────────────────────────────────── */

const cardDim = computed(() => round(mix(1, 0.45, modalOpen.value), 3))

const modalStyle = computed(() => ({
  opacity: String(round(modalOpen.value)),
  transform: `translate3d(0, ${round(mix(1.2, 0, modalOpen.value), 3)}rem, 0) scale(${round(mix(0.97, 1, modalOpen.value), 4)})`,
  pointerEvents: 'none' as const,
}))

const newRowStyle = computed(() => ({
  height: `${round(mix(0, 2.5, added.value), 3)}rem`,
  opacity: String(round(added.value)),
}))

const steveHead = {
  backgroundImage: `url(${steveSkin})`,
  backgroundSize: '800% 800%',
  backgroundPosition: '-100% -100%',
  imageRendering: 'pixelated' as const,
}
</script>

<template>
  <div
    ref="root"
    class="replica scroll-driven relative"
    style="width: 50rem; height: 32rem"
    aria-hidden="true"
  >
    <!-- ── 右侧栏 Accounts card（展开态） ───────────────────────────── -->
    <div
      class="scroll-driven absolute right-0 top-4"
      style="width: 17rem"
      :style="{ filter: `brightness(${cardDim})` }"
    >
      <h3 class="m-0 mb-2 text-sm font-extrabold text-contrast">账户</h3>

      <div class="w-full overflow-clip rounded-xl border border-solid border-surface-5 bg-button-bg">
        <!-- 标题栏：当前账户 -->
        <div class="w-full bg-transparent px-3 py-2">
          <div class="flex w-full min-w-0 gap-2">
            <div
              v-if="selectedIsNew"
              class="flex shrink-0 items-center justify-center rounded-lg text-base font-bold text-white"
              style="width: 2.25rem; height: 2.25rem"
              :style="{ backgroundColor: offlineAvatarColor(USERNAME) }"
            >
              {{ USERNAME.charAt(0).toUpperCase() }}
            </div>
            <div
              v-else
              class="shrink-0 rounded-lg"
              style="width: 2.25rem; height: 2.25rem"
              :style="steveHead"
            />
            <div class="flex min-w-0 w-full flex-col items-start justify-center">
              <span class="w-full truncate text-left text-sm font-semibold text-contrast">
                {{ selectedIsNew ? USERNAME : 'Wemsur' }}
              </span>
              <span class="text-xs text-secondary">
                {{ selectedIsNew ? '离线账户' : '正版账户' }}
              </span>
            </div>
          </div>
        </div>

        <!-- 展开体：账户列表 + 两个登录按钮 -->
        <div class="border-0 border-t border-solid border-surface-5 bg-button-bg pb-2 pt-1">
          <!-- 新增的离线账户，滚动到 0.8 之后从零高度展开在列表顶部 -->
          <div class="scroll-driven overflow-hidden" :style="newRowStyle">
            <div class="flex items-center gap-1">
              <div class="flex min-w-0 shrink grow items-center gap-2 overflow-clip p-2">
                <LauncherIcon
                  :name="selectedIsNew ? 'radio-checked' : 'radio'"
                  class="shrink-0"
                  style="width: 1.25rem; height: 1.25rem"
                  :style="{ color: selectedIsNew ? 'var(--color-brand)' : 'var(--color-secondary)' }"
                />
                <div
                  class="flex shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                  style="width: 1.5rem; height: 1.5rem"
                  :style="{ backgroundColor: offlineAvatarColor(USERNAME) }"
                >
                  {{ USERNAME.charAt(0).toUpperCase() }}
                </div>
                <p
                  class="m-0 min-w-0 truncate text-sm"
                  :class="selectedIsNew ? 'font-semibold text-contrast' : 'text-primary'"
                >
                  {{ USERNAME }}
                </p>
              </div>
              <div
                class="mr-2 inline-flex shrink-0 items-center justify-center rounded-xl bg-button-bg text-primary"
                style="width: 2.25rem; height: 2.25rem"
              >
                <LauncherIcon name="trash" style="width: 1.25rem; height: 1.25rem" />
              </div>
            </div>
          </div>

          <!-- 原有两个账户 -->
          <div class="flex items-center gap-1">
            <div class="flex min-w-0 shrink grow items-center gap-2 overflow-clip p-2">
              <LauncherIcon
                :name="selectedIsNew ? 'radio' : 'radio-checked'"
                class="shrink-0"
                style="width: 1.25rem; height: 1.25rem"
                :style="{ color: selectedIsNew ? 'var(--color-secondary)' : 'var(--color-brand)' }"
              />
              <div class="shrink-0 rounded-md" style="width: 1.5rem; height: 1.5rem" :style="steveHead" />
              <p
                class="m-0 min-w-0 truncate text-sm"
                :class="selectedIsNew ? 'text-primary' : 'font-semibold text-contrast'"
              >
                Wemsur
              </p>
            </div>
            <div
              class="mr-2 inline-flex shrink-0 items-center justify-center rounded-xl bg-button-bg text-primary"
              style="width: 2.25rem; height: 2.25rem"
            >
              <LauncherIcon name="trash" style="width: 1.25rem; height: 1.25rem" />
            </div>
          </div>

          <div class="flex items-center gap-1">
            <div class="flex min-w-0 shrink grow items-center gap-2 overflow-clip p-2">
              <LauncherIcon
                name="radio"
                class="shrink-0"
                style="width: 1.25rem; height: 1.25rem; color: var(--color-secondary)"
              />
              <div
                class="flex shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                style="width: 1.5rem; height: 1.5rem"
                :style="{ backgroundColor: offlineAvatarColor('Alex') }"
              >
                A
              </div>
              <p class="m-0 min-w-0 truncate text-sm text-primary">Alex</p>
            </div>
            <div
              class="mr-2 inline-flex shrink-0 items-center justify-center rounded-xl bg-button-bg text-primary"
              style="width: 2.25rem; height: 2.25rem"
            >
              <LauncherIcon name="trash" style="width: 1.25rem; height: 1.25rem" />
            </div>
          </div>

          <!-- 登录按钮 -->
          <div class="flex flex-col gap-2 px-2 pt-2">
            <div
              class="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-button-bg px-2.5 text-base font-semibold leading-5 text-primary"
              style="box-shadow: var(--shadow-button)"
            >
              <LauncherIcon name="log-in" style="width: 1.25rem; height: 1.25rem" />
              正版登录
            </div>
            <div
              ref="offlineBtn"
              class="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-button-bg px-2.5 text-base font-semibold leading-5 text-primary"
              style="box-shadow: var(--shadow-button)"
            >
              <LauncherIcon name="plus" style="width: 1.25rem; height: 1.25rem" />
              离线登录
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- ── NewModal「添加离线账户」 ───────────────────────────────── -->
    <div
      class="scroll-driven absolute left-0 top-6 flex flex-col rounded-2xl border border-solid border-surface-5 bg-bg-raised"
      style="width: 31.25rem; box-shadow: 0 1.5rem 3rem rgb(0 0 0 / 0.45)"
      :style="modalStyle"
    >
      <div
        class="grid grid-cols-[1fr_auto] items-center gap-4 border-0 border-b border-solid border-surface-5 p-6"
      >
        <span class="truncate text-2xl font-semibold text-contrast">添加离线账户</span>
        <div class="inline-flex items-center justify-center text-secondary" style="width: 1.25rem; height: 1.25rem">
          <LauncherIcon name="x" style="width: 1.25rem; height: 1.25rem" />
        </div>
      </div>

      <div class="flex flex-col gap-4 px-6 py-6">
        <label class="flex flex-col gap-2">
          <span class="text-base font-semibold text-contrast">用户名</span>
          <span
            class="flex h-9 items-center rounded-xl border-none bg-surface-4 px-3 text-base text-contrast"
          >
            <span>{{ typed }}</span>
            <!-- 静态光标：不做闪烁，避免出现与滚动无关的时间动画 -->
            <span
              v-if="modalOpen > 0.5"
              class="ml-px inline-block"
              style="width: 1px; height: 1.125rem; background: var(--color-contrast)"
            />
            <span v-if="!typed" class="text-secondary">3–16 位字母、数字或下划线</span>
          </span>
        </label>
      </div>

      <div class="flex items-center justify-end gap-2 p-4">
        <div
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-solid border-surface-5 bg-transparent px-2.5 text-base font-semibold leading-5 text-contrast"
        >
          <LauncherIcon name="x" style="width: 1.25rem; height: 1.25rem" />
          取消
        </div>
        <div
          ref="addBtn"
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-base font-semibold leading-5"
          style="background: var(--color-brand); color: var(--color-accent-contrast)"
        >
          <LauncherIcon name="plus" style="width: 1.25rem; height: 1.25rem" />
          添加
        </div>
      </div>
    </div>

    <Cursor
      :x="cursor.x"
      :y="cursor.y"
      :pressed="cursor.pressed"
      :ripple="ripple"
      :opacity="cursor.opacity"
    />
  </div>
</template>
