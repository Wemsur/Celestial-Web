<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import UpdateToastDemo from '@/components/launcher/UpdateToastDemo.vue'
</script>

<template>
  <Stage :length="560" v-slot="{ p }">
    <!-- 通知卡：沿用启动器里「右上角弹出」的位置，略微向右出画 -->
    <div class="absolute" style="left: 54rem; top: 7rem">
      <Reveal :p="p" :in-end="0.1" :out-start="0.92" :distance="1.2">
        <Tilt :p="p" :y="-7" :x="3" :drift="0.8" origin="0% 0%">
          <div style="transform: scale(1.8); transform-origin: 0% 0%">
            <UpdateToastDemo :p="p" />
          </div>
        </Tilt>
      </Reveal>
    </div>

    <div class="absolute" style="left: 4rem; top: 26rem">
      <Reveal :p="p" :in-start="0.04" :in-end="0.16" :out-start="0.9">
        <Copy
          eyebrow="自动更新"
          title="新版本自己找上门"
          body="启动时静默检查发布页，有新版就在后台下载，装好后弹一条通知。你可以立刻重启更新，也可以让它在下次退出启动器时自动装上。"
          note="更新走项目自己的发布渠道，不依赖上游的更新服务器；按流量计费的网络下不会自动下载。"
          :measure="30"
        />
      </Reveal>
    </div>
  </Stage>
</template>
