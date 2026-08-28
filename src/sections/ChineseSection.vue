<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import ImageFrame from '@/components/ImageFrame.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import cn1 from '@/assets/images/chinese-1.webp'
import cn2 from '@/assets/images/chinese-2.webp'
import cn3 from '@/assets/images/chinese-3.webp'

/**
 * 完整中文
 *
 * 三张截图沿对角线层叠，依次浮现；最后一张向右下出画。
 */
const shots = [
  { src: cn1, left: 34, top: 3, inStart: 0.06, inEnd: 0.2, outStart: 0.82 },
  { src: cn2, left: 46, top: 17, inStart: 0.2, inEnd: 0.34, outStart: 0.86 },
  { src: cn3, left: 58, top: 31, inStart: 0.34, inEnd: 0.48, outStart: 0.9 },
]
</script>

<template>
  <Stage :length="520" v-slot="{ p }">
    <div class="absolute" style="left: 3rem; top: 19rem">
      <Reveal :p="p" :in-end="0.12" :out-start="0.9">
        <Copy
          eyebrow="完整中文"
          title="每一处文案都说中文"
          body="不是机翻的半成品。设置项、错误提示、模组元数据、下载进度、日志面板逐条对照上游词条翻译，并随版本持续跟进。"
          note="界面语言仍然可以随时切回英文等原生语言。"
          :measure="28"
        />
      </Reveal>
    </div>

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
        :blur="6"
      >
        <Tilt :p="p" :y="-9" :x="3" :drift="0.8" origin="50% 50%">
          <ImageFrame :src="shot.src" :width="40" />
        </Tilt>
      </Reveal>
    </div>
  </Stage>
</template>
