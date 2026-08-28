/**
 * 把一次指针拖动换算成滚动进度
 *
 * 站内的铁律是「所有动画量都是滚动位置的纯函数」。可拖动的展示物看起来像是
 * 例外，其实不是：拖动**不直接驱动动画**，它只是把滚动位置挪到对应的地方，
 * 之后画面照旧由进度算出来。所以拖完松手，滚轮接着往下滚，两者是同一个量，
 * 位置不会打架，章节轴上的进度条也跟着一起走。
 *
 * 所需的 section 元素靠 `closest('[data-stage]')` 现场找 —— `Stage` 的根带这个标记，
 * 也正是 `observeProgress` 观察的那个元素。
 * 用标记而不是 `closest('section')`：复刻件自己也可能是 `<section>`
 * （`HueSlider` 就照抄了启动器的标签），那样会找到复刻件本身，
 * `seekProgress` 算出的行程是负的，于是静静地什么都不做。
 * 也不用 provide / inject：可拖动的组件都是通过作用域插槽写在 `Stage` 外面的
 * 模板里，注入链未必如直觉那样穿过 `Stage`。DOM 关系是确定的。
 */

import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { seekProgress } from '@/lib/scroll'

export interface DragFrame {
  /** 指针在元素内的归一化横/纵坐标（0→1 为左/上到右/下边缘，可越界） */
  fx: number
  fy: number
  /** 相对按下点的位移，单位同样是「元素自身宽/高的比例」 */
  dfx: number
  dfy: number
  /** 相对按下点的位移，屏幕像素 */
  dx: number
  dy: number
  /**
   * 元素外层 transform 的缩放系数（屏幕尺寸 ÷ 布局尺寸）。
   * 复刻件普遍套着 `scale(N)`，要换算回元素自己的 rem 就得除掉它。
   */
  scale: number
  /** 按下那一刻的 section 进度 */
  startP: number
}

export interface ProgressDragOptions {
  /** 按下那一刻的进度，通常直接给 `() => props.p` */
  progress: () => number
  /** 把当前这一帧的拖动换算成目标进度（0→1） */
  toProgress: (frame: DragFrame) => number
  /**
   * 拖动轴向。横向拖动写 `'x'`，于是 `touch-action: pan-y` ——
   * 触屏上竖着滑仍然能翻页，只有横向手势被这个元素接走。
   */
  axis?: 'x' | 'y'
}

export function useProgressDrag(
  el: Ref<HTMLElement | null>,
  opts: ProgressDragOptions,
): { dragging: Ref<boolean> } {
  const dragging = ref(false)

  let pointer = -1
  let startX = 0
  let startY = 0
  let startP = 0
  let scale = 1
  /** 按下那一刻的屏幕矩形。拖动过程中元素自己会动（滚轮在转、Tilt 在扫），
   *  每帧重测会让映射跟着元素一起漂，所以只测一次。 */
  let rect = { left: 0, top: 0, width: 1, height: 1 }

  function frameOf(ev: PointerEvent): DragFrame {
    const dx = ev.clientX - startX
    const dy = ev.clientY - startY
    return {
      fx: (ev.clientX - rect.left) / rect.width,
      fy: (ev.clientY - rect.top) / rect.height,
      dfx: dx / rect.width,
      dfy: dy / rect.height,
      dx,
      dy,
      scale,
      startP,
    }
  }

  function apply(ev: PointerEvent): void {
    const node = el.value
    if (!node) return
    const stage = node.closest('[data-stage]')
    if (!stage) return
    seekProgress(stage as HTMLElement, opts.toProgress(frameOf(ev)))
  }

  function onDown(ev: PointerEvent): void {
    const node = el.value
    if (!node || dragging.value) return
    // 只接主键 / 触摸 / 笔，右键与中键留给浏览器
    if (ev.pointerType === 'mouse' && ev.button !== 0) return

    const box = node.getBoundingClientRect()
    if (box.width <= 0 || box.height <= 0) return

    rect = { left: box.left, top: box.top, width: box.width, height: box.height }
    scale = node.offsetWidth > 0 ? box.width / node.offsetWidth : 1
    startX = ev.clientX
    startY = ev.clientY
    startP = opts.progress()
    pointer = ev.pointerId
    dragging.value = true

    node.setPointerCapture?.(pointer)
    // 阻止图片原生拖拽与文本选择；滚动不受影响（touch-action 已经放行竖滑）
    ev.preventDefault()
    apply(ev)
  }

  function onMove(ev: PointerEvent): void {
    if (!dragging.value || ev.pointerId !== pointer) return
    ev.preventDefault()
    apply(ev)
  }

  function onUp(ev: PointerEvent): void {
    if (ev.pointerId !== pointer) return
    dragging.value = false
    pointer = -1
    el.value?.releasePointerCapture?.(ev.pointerId)
  }

  onMounted(() => {
    const node = el.value
    if (!node) return
    // 指针捕获会把后续事件全部路由到这个元素上，所以三个监听都挂在它自己身上
    node.addEventListener('pointerdown', onDown)
    node.addEventListener('pointermove', onMove)
    node.addEventListener('pointerup', onUp)
    node.addEventListener('pointercancel', onUp)
    node.style.touchAction = opts.axis === 'y' ? 'pan-x' : 'pan-y'
  })

  onBeforeUnmount(() => {
    const node = el.value
    if (!node) return
    node.removeEventListener('pointerdown', onDown)
    node.removeEventListener('pointermove', onMove)
    node.removeEventListener('pointerup', onUp)
    node.removeEventListener('pointercancel', onUp)
  })

  return { dragging }
}
