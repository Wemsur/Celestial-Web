/**
 * 章节清单
 *
 * 顺序必须与 App.vue 里 <main> 内部 section 的顺序**逐一对应** ——
 * 右侧章节轴（SectionRail）是按 index 把这里的标签配到
 * `main > section` 的第 index 个元素上的，没有别的绑定方式。
 * 增删或调换 section 时，这个数组要一起改。
 *
 * 长度（:length）仍写在各自的 section 组件里：那是构图节奏的一部分，
 * 和它的动画时间轴放在一起改比集中在这里更不容易改错。
 */
export interface SectionMeta {
  /** 章节轴 tooltip 上显示的短标签 */
  label: string
}

export const SECTIONS: SectionMeta[] = [
  { label: '首页' },
  { label: '多版本库' },
  { label: '兼容 .minecraft' },
  { label: '文件夹即真相' },
  { label: '自定义主题色' },
  { label: '自定义背景' },
  { label: '离线登录' },
  { label: '完整中文' },
  { label: '无广告' },
  { label: '自动更新' },
  { label: '跟进上游' },
  { label: '下载' },
]
