<template>
  <view class="page">
    <input
      v-model="target"
      class="auth-input"
      type="text"
      placeholder="已绑定的手机号或邮箱"
      maxlength="254"
    />
    <view class="code-row">
      <input
        v-model="code"
        class="auth-input code-input"
        type="text"
        placeholder="6 位验证码"
        maxlength="6"
      />
      <button class="send-btn" :disabled="sending || countdown > 0" @click="sendCode">
        {{ countdown ? `${countdown}s` : '获取验证码' }}
      </button>
    </view>
    <input
      v-model="password"
      class="auth-input"
      password
      placeholder="设置新密码（8–64 个字符）"
      maxlength="64"
    />
    <input
      v-model="confirmPassword"
      class="auth-input"
      password
      placeholder="再次输入新密码"
      maxlength="64"
    />
    <button class="submit-btn" :disabled="loading" :loading="loading" @click="reset">
      重置密码
    </button>
    <wd-toast selector="password-reset" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { onUnmounted, ref } from 'vue'

import { resetPassword, sendAuthCode } from '@/api/auth'
import { resolveIdentityType } from '@/utils/identity'

const toast = useToast('password-reset')
const target = ref('')
const code = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const sending = ref(false)
const countdown = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

async function sendCode() {
  if (!target.value.trim()) {
    toast.info('请输入手机号或邮箱')
    return
  }
  sending.value = true
  try {
    await sendAuthCode(resolveIdentityType(target.value.trim()), target.value.trim())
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

async function reset() {
  if (!target.value.trim() || !code.value.trim() || !password.value) {
    toast.info('请填写账号、验证码和新密码')
    return
  }
  if (password.value !== confirmPassword.value) {
    toast.info('两次输入的密码不一致')
    return
  }
  loading.value = true
  try {
    await resetPassword(
      resolveIdentityType(target.value.trim()),
      target.value.trim(),
      code.value.trim(),
      password.value,
    )
    toast.success('密码已重置，请登录')
    setTimeout(() => uni.navigateBack(), 500)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '重置失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 40rpx 48rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}
.auth-input {
  box-sizing: border-box;
  width: 100%;
  height: 92rpx;
  margin-bottom: 16rpx;
  padding: 0 24rpx;
  border: 1px solid $tempo-line2;
  border-radius: $tempo-radius-md;
  background: #fff;
  font-size: 25rpx;
}
.code-row {
  display: flex;
  gap: 12rpx;
}
.code-input {
  flex: 1;
  min-width: 0;
}
.send-btn {
  width: 220rpx;
  height: 92rpx;
  margin: 0 0 16rpx;
  padding: 0 8rpx;
  border: 1px solid $tempo-line2;
  border-radius: $tempo-radius-md;
  background: #fff;
  color: $tempo-ink;
  font-size: 22rpx;
  line-height: 90rpx;
}
.send-btn::after {
  border: 0;
}
.submit-btn {
  width: 100%;
  height: 96rpx;
  margin-top: 8rpx;
  border: 0;
  border-radius: $tempo-radius-md;
  background: $tempo-ink;
  color: #fff;
  font-size: 28rpx;
  line-height: 96rpx;
}
.submit-btn::after {
  border: 0;
}
.submit-btn[disabled] {
  opacity: 0.55;
}
</style>
