<template>
  <view class="page">
    <wd-cell-group title="已绑定方式" insert border>
      <wd-cell
        title="微信"
        :label="wechat?.bound ? '微信身份已关联到当前账号' : '绑定后可用微信一键登录'"
        :value="wechat?.bound ? '已绑定' : '未绑定'"
      />
      <!-- #ifdef MP-WEIXIN -->
      <wd-button
        v-if="!wechat?.bound"
        class="wechat-button"
        block
        :loading="bindingWechat"
        @click="bindWechatAccount"
        >绑定当前微信</wd-button
      >
      <!-- #endif -->
      <wd-cell
        title="手机号"
        :label="phone?.maskedValue || '绑定后可用手机号和密码登录'"
        :value="phone?.bound ? '已绑定' : '未绑定'"
      />
      <wd-cell
        title="邮箱"
        :label="email?.maskedValue || '绑定后可用邮箱和密码登录'"
        :value="email?.bound ? '已绑定' : '未绑定'"
      />
    </wd-cell-group>

    <view class="bind-card">
      <text class="section-title">{{ selectedType === 'PHONE' ? '绑定手机号' : '绑定邮箱' }}</text>
      <view class="switch-row">
        <text
          :class="['switch-option', { active: selectedType === 'PHONE' }]"
          @click="selectedType = 'PHONE'"
          >手机号</text
        >
        <text
          :class="['switch-option', { active: selectedType === 'EMAIL' }]"
          @click="selectedType = 'EMAIL'"
          >邮箱</text
        >
      </view>
      <text v-if="selectedBound" class="bound-note"
        >此方式已绑定。登录时使用已绑定的邮箱或手机号即可。</text
      >
      <template v-else>
        <input
          v-model="target"
          class="field"
          type="text"
          :placeholder="
            selectedType === 'PHONE' ? '请输入手机号（可带国家区号）' : '请输入邮箱地址'
          "
        />
        <view class="code-row">
          <input
            v-model="code"
            class="field code-field"
            type="text"
            placeholder="6 位验证码"
            maxlength="6"
          />
          <button class="send-btn" :disabled="countdown > 0 || sending" @click="sendCode">
            {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
          </button>
        </view>
        <wd-button type="primary" block :loading="saving" @click="bind">验证并绑定</wd-button>
      </template>
      <text class="note">绑定后，微信、手机号和邮箱都会登录到当前账号。</text>
    </view>

    <view class="bind-card password-card">
      <text class="section-title">登录密码</text>
      <text class="note password-help">设置后，可用已绑定的手机号或邮箱和密码登录。</text>
      <view class="switch-row">
        <text
          :class="['switch-option', { active: passwordType === 'PHONE' }]"
          @click="passwordType = 'PHONE'"
          >手机号</text
        >
        <text
          :class="['switch-option', { active: passwordType === 'EMAIL' }]"
          @click="passwordType = 'EMAIL'"
          >邮箱</text
        >
      </view>
      <text v-if="!passwordIdentityBound" class="bound-note"
        >请先绑定{{ passwordType === 'PHONE' ? '手机号' : '邮箱' }}，再设置密码。</text
      >
      <template v-else>
        <input
          v-model="passwordTarget"
          class="field"
          type="text"
          :placeholder="passwordType === 'PHONE' ? '输入已绑定手机号' : '输入已绑定邮箱'"
          maxlength="254"
        />
        <view class="code-row">
          <input
            v-model="passwordCode"
            class="field code-field"
            type="text"
            placeholder="6 位验证码"
            maxlength="6"
          />
          <button
            class="send-btn"
            :disabled="passwordCountdown > 0 || passwordSending"
            @click="sendPasswordCode"
          >
            {{ passwordCountdown > 0 ? `${passwordCountdown}s` : '获取验证码' }}
          </button>
        </view>
        <input
          v-model="newPassword"
          class="field"
          password
          placeholder="设置密码（8–64 个字符）"
          maxlength="64"
        />
        <input
          v-model="confirmPassword"
          class="field"
          password
          placeholder="再次输入密码"
          maxlength="64"
        />
        <wd-button type="primary" block :loading="savingPassword" @click="savePassword"
          >验证并设置密码</wd-button
        >
      </template>
    </view>
    <wd-toast selector="security" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import {
  bindIdentity,
  bindWechat,
  getIdentities,
  sendAuthCode,
  setPassword,
  type AppIdentity,
} from '@/api/auth'

const toast = useToast('security')
const identities = ref<AppIdentity[]>([])
const selectedType = ref<'PHONE' | 'EMAIL'>('PHONE')
const target = ref('')
const code = ref('')
const countdown = ref(0)
const sending = ref(false)
const saving = ref(false)
const bindingWechat = ref(false)
const passwordType = ref<'PHONE' | 'EMAIL'>('PHONE')
const passwordTarget = ref('')
const passwordCode = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordCountdown = ref(0)
const passwordSending = ref(false)
const savingPassword = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
let passwordTimer: ReturnType<typeof setInterval> | undefined
const phone = computed(() => identities.value.find((item) => item.type === 'PHONE'))
const email = computed(() => identities.value.find((item) => item.type === 'EMAIL'))
const wechat = computed(() => identities.value.find((item) => item.type === 'WECHAT'))
const selectedBound = computed(() =>
  identities.value.some((item) => item.type === selectedType.value && item.bound),
)
const passwordIdentityBound = computed(() =>
  identities.value.some((item) => item.type === passwordType.value && item.bound),
)

async function refresh() {
  identities.value = await getIdentities()
}
async function sendCode() {
  if (!target.value.trim()) {
    toast.info(selectedType.value === 'PHONE' ? '请输入手机号' : '请输入邮箱')
    return
  }
  sending.value = true
  try {
    await sendAuthCode(selectedType.value, target.value.trim())
    countdown.value = 60
    timer = setInterval(() => {
      if (countdown.value > 0) countdown.value -= 1
      else if (timer) clearInterval(timer)
    }, 1000)
    toast.success('验证码已发送')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '验证码发送失败')
  } finally {
    sending.value = false
  }
}
async function bind() {
  if (!target.value.trim() || !code.value.trim()) {
    toast.info('请填写账号和验证码')
    return
  }
  saving.value = true
  try {
    await bindIdentity(selectedType.value, target.value.trim(), code.value.trim())
    target.value = ''
    code.value = ''
    await refresh()
    toast.success('绑定成功')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '绑定失败')
  } finally {
    saving.value = false
  }
}
function getWechatLoginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.login({
      provider: 'weixin',
      success: (res) => (res.code ? resolve(res.code) : reject(new Error('未获取到微信登录凭证'))),
      fail: reject,
    })
    // #endif
    // #ifndef MP-WEIXIN
    reject(new Error('当前环境不支持微信绑定'))
    // #endif
  })
}
async function bindWechatAccount() {
  bindingWechat.value = true
  try {
    await bindWechat(await getWechatLoginCode())
    await refresh()
    toast.success('微信绑定成功')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '微信绑定失败')
  } finally {
    bindingWechat.value = false
  }
}
async function sendPasswordCode() {
  if (!passwordTarget.value.trim()) {
    toast.info(passwordType.value === 'PHONE' ? '请输入手机号' : '请输入邮箱')
    return
  }
  passwordSending.value = true
  try {
    await sendAuthCode(passwordType.value, passwordTarget.value.trim())
    passwordCountdown.value = 60
    passwordTimer = setInterval(() => {
      if (passwordCountdown.value > 0) passwordCountdown.value -= 1
      else if (passwordTimer) clearInterval(passwordTimer)
    }, 1000)
    toast.success('验证码已发送')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '验证码发送失败')
  } finally {
    passwordSending.value = false
  }
}
async function savePassword() {
  if (!passwordTarget.value.trim() || !passwordCode.value.trim() || !newPassword.value) {
    toast.info('请填写账号、验证码和密码')
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    toast.info('两次输入的密码不一致')
    return
  }
  savingPassword.value = true
  try {
    await setPassword(
      passwordType.value,
      passwordTarget.value.trim(),
      passwordCode.value.trim(),
      newPassword.value,
    )
    passwordTarget.value = ''
    passwordCode.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    toast.success('密码已设置')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '密码设置失败')
  } finally {
    savingPassword.value = false
  }
}
onMounted(() => {
  refresh().catch(() => toast.error('账号信息加载失败'))
})
onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (passwordTimer) clearInterval(passwordTimer)
})
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding: 22rpx 30rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}
.bind-card {
  margin-top: 24rpx;
  padding: 28rpx;
  border: 1px solid $tempo-line;
  border-radius: $tempo-radius-lg;
  background: #fff;
}
.section-title {
  display: block;
  margin-bottom: 24rpx;
  color: $tempo-ink;
  font-size: 28rpx;
  font-weight: 600;
}
.switch-row {
  display: flex;
  gap: 26rpx;
  margin-bottom: 18rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
}
.switch-option.active {
  color: $tempo-ink;
  font-weight: 600;
}
.field {
  box-sizing: border-box;
  width: 100%;
  height: 84rpx;
  margin-bottom: 16rpx;
  padding: 0 22rpx;
  border: 1px solid $tempo-line2;
  border-radius: $tempo-radius-md;
  background: #fff;
  font-size: 25rpx;
}
.code-row {
  display: flex;
  gap: 12rpx;
}
.code-field {
  flex: 1;
  min-width: 0;
}
.send-btn {
  width: 210rpx;
  height: 84rpx;
  margin: 0 0 16rpx;
  padding: 0;
  border: 1px solid $tempo-line2;
  border-radius: $tempo-radius-md;
  background: #fff;
  color: $tempo-ink;
  font-size: 22rpx;
  line-height: 82rpx;
}
.send-btn::after {
  border: 0;
}
.note {
  display: block;
  margin-top: 18rpx;
  color: $tempo-ink3;
  font-size: 21rpx;
  line-height: 1.6;
}
.bound-note {
  display: block;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.6;
}
.wechat-button {
  margin: 16rpx 0 0;
}
.password-card {
  margin-top: 24rpx;
}
.password-help {
  margin-top: -12rpx;
  margin-bottom: 24rpx;
}
</style>
