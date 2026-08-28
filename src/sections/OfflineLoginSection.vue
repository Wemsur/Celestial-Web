<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import MobileStack from '@/components/MobileStack.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import OfflineLoginDemo from '@/components/launcher/OfflineLoginDemo.vue'
import { mix, phase, round, smooth } from '@/lib/ease'
import { narrow } from '@/lib/viewport'

/**
 * 离线登录
 *
 * 复刻件是 50rem × 32rem 的一整块：右侧是侧栏账户卡，左侧是「添加离线账户」
 * 弹窗，脚本化鼠标从右往左走。
 *
 * 窄版缩到 0.62（约 31rem 宽），仍然比一屏的 24rem 宽 7rem，
 * 所以额外给一段随滚动的横移：先把右侧的账户卡框进画面，
 * 鼠标往左走的时候画面跟着往右移，正好交接到弹窗上。
 * 换句话说竖屏里「镜头跟着鼠标走」，而不是把整块压扁到看不清字。
 */
const NARROW_SCALE = 0.62
/** 横移幅度 = (31rem - 24rem) / 2，两端刚好各贴住复刻件的一侧边缘 */
const NARROW_PAN = 3.5

/** transform: scale() 不改变布局盒子，所以缩放后的实际占位要自己写出来，
 *  否则这一块仍按 50rem × 32rem 参与竖向布局，把整组顶出一屏。 */
const NARROW_BOX = {
  width: `${round(50 * NARROW_SCALE, 2)}rem`,
  height: `${round(32 * NARROW_SCALE, 2)}rem`,
}

const panStyle = (p: number) => ({
  transform: `translate3d(${round(mix(-NARROW_PAN, NARROW_PAN, smooth(phase(p, 0.22, 0.45))), 3)}rem, 0, 0)`,
})
</script>

<template>
  <Stage :length="720" v-slot="{ p }">
    <!-- ── 窄版 ───────────────────────────────────────────────────────── -->
    <MobileStack
      v-if="narrow"
      :p="p"
      eyebrow="离线登录"
      title="没有账号，也能直接进游戏"
      body="侧栏里正版账户与离线账户并列管理，随时切换。新建一个离线身份只需要填个用户名 —— 3 到 16 位的字母、数字或下划线。"
      note="离线账户用于单机与局域网；需要正版验证的服务器仍然要用正版账户登录。"
      :text-out="0.94"
      :visual-in="0.1"
      :visual-out="0.96"
      :gap="2"
      bleed
    >
      <div class="scroll-driven" :style="panStyle(p)">
        <Tilt :p="p" :y="-5" :x="3" :drift="0.7" origin="50% 30%">
          <div :style="NARROW_BOX">
            <div
              :style="{ transform: `scale(${NARROW_SCALE})`, transformOrigin: '0% 0%' }"
            >
              <OfflineLoginDemo :p="p" />
            </div>
          </div>
        </Tilt>
      </div>
    </MobileStack>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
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
    </template>
  </Stage>
</template>
