<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import OfflineLoginDemo from '@/components/launcher/OfflineLoginDemo.vue'
</script>

<template>
  <Stage :length="720" v-slot="{ p }">
    <div class="absolute" style="left: 2rem; top: 15rem">
      <Reveal :p="p" :in-end="0.12" :out-start="0.94">
        <Copy
          eyebrow="离线登录"
          title="没有账号，也能直接进游戏"
          body="侧栏里正版账户与离线账户并列管理，随时切换。新建一个离线身份只需要填个用户名 —— 3 到 16 位的字母、数字或下划线。"
          note="离线账户用于单机与局域网；需要正版验证的服务器仍然要用正版账户登录。"
          :measure="26"
        />
      </Reveal>
    </div>

    <!-- 侧栏账户卡 + 添加离线账户弹窗 + 脚本化鼠标，全部不可点击 -->
    <div class="absolute" style="left: 31rem; top: 7rem">
      <Reveal :p="p" :in-end="0.1" :out-start="0.96" :distance="1.2">
        <Tilt :p="p" :y="-5" :x="3" :drift="0.7" origin="50% 30%">
          <div style="transform: scale(1.3); transform-origin: 0% 0%">
            <OfflineLoginDemo :p="p" />
          </div>
        </Tilt>
      </Reveal>
    </div>
  </Stage>
</template>
