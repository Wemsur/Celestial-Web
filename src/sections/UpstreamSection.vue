<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import ImageFrame from '@/components/ImageFrame.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import home from '@/assets/images/upstream-home.webp'
import iconEditor from '@/assets/images/upstream-icon-editor.webp'
import share from '@/assets/images/upstream-share.webp'
import { narrow } from '@/lib/viewport'

/**
 * 跟进上游
 *
 * 三张图分别对应重做的首页、实例图标编辑器、实例分享；
 * 左右两张各自向画布外出画，中间那张完整可见。
 */
const shots = [
  { src: home, alt: '重做的首页', left: -8, top: 4, width: 40, inStart: 0.06, inEnd: 0.2, outStart: 0.84, y: 8 },
  { src: iconEditor, alt: '实例图标编辑器', left: 36, top: 2, width: 40, inStart: 0.18, inEnd: 0.32, outStart: 0.88, y: -4 },
  { src: share, alt: '实例分享', left: 56, top: 27, width: 42, inStart: 0.3, inEnd: 0.44, outStart: 0.92, y: -9 },
]

/** 窄版：同样三张、同样的时间窗口，改成一叠 24rem × 22rem 的层叠。
 *  倾斜角一正一负保留（左右分开的感觉在竖屏里靠倾斜方向体现）。 */
const mobileShots = [
  { src: home, alt: '重做的首页', left: 0, top: 0, width: 19, inStart: 0.06, inEnd: 0.2, outStart: 0.84, y: 8 },
  { src: iconEditor, alt: '实例图标编辑器', left: 2.5, top: 5, width: 19, inStart: 0.18, inEnd: 0.32, outStart: 0.88, y: -4 },
  { src: share, alt: '实例分享', left: 5, top: 10, width: 20, inStart: 0.3, inEnd: 0.44, outStart: 0.92, y: -9 },
]

const items = ['重做的首页', '实例图标编辑器', '实例分享']
</script>

<template>
  <Stage :length="600" v-slot="{ p }">
    <!-- ── 窄版 ───────────────────────────────────────────────────────── -->
    <div v-if="narrow" class="absolute inset-0 flex flex-col items-center justify-center">
      <div class="w-full" style="max-width: 30rem; padding-left: 1.5rem; padding-right: 1.5rem">
        <Reveal :p="p" :in-end="0.14" :out-start="0.9">
          <Copy
            eyebrow="跟进上游"
            title="上游的新东西，这里也有"
            body="Celestial 持续把 Modrinth App 的更新合进来，上游的新功能不会因为分叉而缺席，中文与本地化改动跟着一起合。"
          />
          <ul class="m-0 mt-4 flex list-none flex-col gap-1.5 p-0">
            <li
              v-for="item in items"
              :key="item"
              class="flex items-center gap-2.5 text-[0.9375rem] text-primary"
            >
              <span
                class="inline-block shrink-0 rounded-full"
                style="width: 0.3125rem; height: 0.3125rem; background: var(--color-brand)"
              />
              {{ item }}
            </li>
          </ul>
        </Reveal>
      </div>

      <!-- 层叠区：高度写死，免得三张图先后进出时把上面的文案顶来顶去 -->
      <div class="relative mt-7" style="width: 24rem; height: 22rem">
        <div
          v-for="(shot, i) in mobileShots"
          :key="i"
          class="absolute"
          :style="{ left: `${shot.left}rem`, top: `${shot.top}rem`, zIndex: String(10 + i) }"
        >
          <Reveal
            :p="p"
            :in-start="shot.inStart"
            :in-end="shot.inEnd"
            :out-start="shot.outStart"
            :distance="1.2"
            :blur="5"
          >
            <Tilt :p="p" :y="shot.y" :x="3" :drift="0.8" origin="50% 50%">
              <ImageFrame :src="shot.src" :alt="shot.alt" :width="shot.width" />
            </Tilt>
          </Reveal>
        </div>
      </div>
    </div>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
      <div
        v-for="(shot, i) in shots"
        :key="i"
        class="absolute"
        :style="{ left: `${shot.left}rem`, top: `${shot.top}rem`, zIndex: String(10 + i) }"
      >
        <Reveal
          :p="p"
          :in-start="shot.inStart"
          :in-end="shot.inEnd"
          :out-start="shot.outStart"
          :distance="1.8"
          :blur="5"
        >
          <Tilt :p="p" :y="shot.y" :x="3" :drift="0.8" origin="50% 50%">
            <ImageFrame :src="shot.src" :alt="shot.alt" :width="shot.width" />
          </Tilt>
        </Reveal>
      </div>

      <div class="absolute" style="left: 4rem; top: 32rem; z-index: 20">
        <Reveal :p="p" :in-end="0.14" :out-start="0.9">
          <Copy
            eyebrow="跟进上游"
            title="上游的新东西，这里也有"
            body="Celestial 持续把 Modrinth App 的更新合进来，上游的新功能不会因为分叉而缺席，中文与本地化改动跟着一起合。"
            :measure="30"
          />
          <ul class="m-0 mt-5 flex list-none flex-col gap-2 p-0">
            <li v-for="item in items" :key="item" class="flex items-center gap-2.5 text-[1rem] text-primary">
              <span
                class="inline-block shrink-0 rounded-full"
                style="width: 0.375rem; height: 0.375rem; background: var(--color-brand)"
              />
              {{ item }}
            </li>
          </ul>
        </Reveal>
      </div>
    </template>
  </Stage>
</template>
