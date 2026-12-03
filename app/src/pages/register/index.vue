<template>
  <view class="page">
    <wd-form
      custom-class="form-card"
      ref="formRef"
      :model="formModel"
      :schema="formSchema"
      error-type="message"
      size="large"
      border
      center
    >
      <wd-form-item prop="target" title="账号" required>
        <wd-input
          custom-class="auth-input"
          v-model="formModel.target"
          placeholder="手机号或邮箱"
          :maxlength="254"
          clearable
        />
      </wd-form-item>
      <wd-form-item prop="code" title="验证码" required>
        <wd-input
          custom-class="auth-input code-input"
          v-model="formModel.code"
          placeholder="6 位验证码"
          :maxlength="6"
          type="number"
        >
          <template #suffix>
            <wd-button
              custom-class="send-code-button"
              size="small"
              variant="plain"
              type="info"
              :disabled="sending || countdown > 0"
              @click="sendCode"
            >
              {{ countdown ? `${countdown}s` : '获取验证码' }}
            </wd-button>
          </template>
        </wd-input>
      </wd-form-item>
      <wd-form-item prop="password" title="密码" required>
        <wd-input
          custom-class="auth-input"
          v-model="formModel.password"
          placeholder="设置密码（8–64 个字符）"
          :maxlength="64"
          show-password
        />
      </wd-form-item>
      <wd-form-item prop="confirmPassword" title="确认密码" required>
        <wd-input
          custom-class="auth-input"
          v-model="formModel.confirmPassword"
          placeholder="再次输入密码"
          :maxlength="64"
          show-password
        />
      </wd-form-item>
    </wd-form>
    <view class="auth-submit-button">
      <wd-button type="primary" size="large" :loading="loading" @click="register" block
        >验证并注册</wd-button
      >
    </view>
    <wd-toast selector="register" />
  </view>
</template>

<script setup lang="ts">
import { useToast, type FormSchema } from '@wot-ui/ui'
import { onUnmounted, reactive, ref } from 'vue'

import { sendAuthCode } from '@/api/auth'
import { useUserStore } from '@/stores/user'
import { resolveIdentityType } from '@/utils/identity'

const toast = useToast('register')
const userStore = useUserStore()
const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const formModel = reactive({ target: '', code: '', password: '', confirmPassword: '' })
const formSchema: FormSchema = {
  validate(model) {
    const issues = []
    if (!String(model.target ?? '').trim())
      issues.push({ path: ['target'], message: '请输入手机号或邮箱' })
    if (!String(model.code ?? '').trim()) issues.push({ path: ['code'], message: '请输入验证码' })
    if (!String(model.password ?? '')) issues.push({ path: ['password'], message: '请输入密码' })
    if (!String(model.confirmPassword ?? ''))
      issues.push({ path: ['confirmPassword'], message: '请再次输入密码' })
    else if (model.password !== model.confirmPassword)
      issues.push({ path: ['confirmPassword'], message: '两次输入的密码不一致' })
    return issues
  },
}
const loading = ref(false)
const sending = ref(false)
const countdown = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

async function sendCode() {
  if (!formModel.target.trim()) {
    toast.info('请输入手机号或邮箱')
    return
  }
  sending.value = true
  try {
    await sendAuthCode(resolveIdentityType(formModel.target.trim()), formModel.target.trim())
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

async function register() {
  const validation = await formRef.value?.validate()
  if (!validation?.valid) return

  loading.value = true
  try {
    await userStore.registerByCode(
      resolveIdentityType(formModel.target.trim()),
      formModel.target.trim(),
      formModel.code.trim(),
      formModel.password,
    )
    uni.showToast({ icon: 'success', title: '注册成功' })
    uni.reLaunch({ url: '/pages/index/index' })
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '注册失败，请稍后重试')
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

:deep(.form-card) {
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}

.auth-submit-button {
  margin-top: 24rpx;
}
</style>
