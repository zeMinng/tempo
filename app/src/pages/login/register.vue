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
    <ProfileGuide :model-value="guideVisible" @update:model-value="onGuideToggle" />

    <wd-toast selector="register" />
  </view>
</template>

<script setup lang="ts">
import { type FormSchema, useToast } from '@wot-ui/ui'
import { reactive, ref } from 'vue'

import { registerAccount, sendAuthCode } from '@/api/auth'
import ProfileGuide from '@/components/ProfileGuide.vue'
import { useCountdown } from '@/composables/use-countdown'
import { useProfileGuide } from '@/composables/use-profile-guide'
import { useUserStore } from '@/store/modules/user'
import type { VerifyCodeFormModel } from '@/types/auth'
import { createIssueCollector } from '@/utils/auth-form'
import { resolveIdentityType } from '@/utils/identity'

const toast = useToast('register')
const userStore = useUserStore()
const { visible: guideVisible, afterAuth, onToggle: onGuideToggle } = useProfileGuide()
const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const formModel = reactive<VerifyCodeFormModel>({
  target: '',
  code: '',
  password: '',
  confirmPassword: '',
})
const { countdown, sending, start: startCountdown } = useCountdown()
const loading = ref(false)

const formSchema: FormSchema = {
  validate(model) {
    const data = model as VerifyCodeFormModel
    const form = createIssueCollector<VerifyCodeFormModel>()
    form.required('target', data.target, '请输入手机号或邮箱')
    form.required('code', data.code, '请输入验证码')
    form.required('password', data.password, '请输入密码')
    form.confirm(data.password, data.confirmPassword, {
      empty: '请再次输入密码',
      mismatch: '两次输入的密码不一致',
    })
    return form.issues
  },
}

async function sendCode() {
  const target = formModel.target.trim()
  if (!target) {
    toast.info('请输入手机号或邮箱')
    return
  }
  sending.value = true
  try {
    await sendAuthCode(resolveIdentityType(target), target)
    startCountdown()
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

  const target = formModel.target.trim()
  loading.value = true
  try {
    // 接口在页面里调，store 只负责收登录态
    const result = await registerAccount({
      code: formModel.code.trim(),
      password: formModel.password,
      target,
      type: resolveIdentityType(target),
    })
    userStore.setLoginResult(result)
    afterAuth(result)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '注册失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.page {
  height: 100%;
  padding: 12rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
}
:deep(.form-card) {
  border-radius: 8px;
  overflow: hidden;
}
.auth-submit-button {
  margin-top: 24rpx;
}
</style>
