<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import MobileStack from '@/components/MobileStack.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import UpdateToastDemo from '@/components/launcher/UpdateToastDemo.vue'
import { narrow } from '@/lib/viewport'
</script>

<template>
  <Stage :length="560" v-slot="{ p }">
    <!-- ── 窄版 ─────────────────────────────────────────────────────────
         宽版把通知卡放在右上、文案在左下，读的顺序是「先看到弹窗，再读说明」。
         竖屏用 visualFirst 保住这个顺序：通知卡在上，文案在下。
         27.5rem × 20rem 的复刻件按 0.8 收到 22rem × 16rem，完整放进屏内 ——
         这块东西本身就是一条通知，切掉一角就不像通知了。 -->
    <MobileStack
      v-if="narrow"
      :p="p"
      eyebrow="自动更新"
      title="新版本自己找上门"
      body="启动时静默检查发布页，有新版就在后台下载，装好后弹一条通知。你可以立刻重启更新，也可以让它在下次退出启动器时自动装上。"
      note="更新走项目自己的发布渠道，不依赖上游的更新服务器；按流量计费的网络下不会自动下载。"
      :text-in="0.16"
      :text-out="0.9"
      :visual-in="0.1"
      :visual-out="0.92"
      :gap="2.5"
      visual-first
    >
      <Tilt :p="p" :y="-7" :x="3" :drift="0.8" origin="50% 50%">
        <!-- 外层写出缩放后的实际占位（27.5 × 20 的 0.8），
             因为 transform: scale() 不改变布局盒子。 -->
        <div style="width: 22rem; height: 16rem">
          <div style="transform: scale(0.8); transform-origin: 0% 0%">
            <UpdateToastDemo :p="p" />
          </div>
        </div>
      </Tilt>
    </MobileStack>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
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
    </template>
  </Stage>
</template>
