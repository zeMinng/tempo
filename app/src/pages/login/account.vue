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
      <wd-form-item prop="password" title="密码" required>
        <wd-input
          custom-class="auth-input"
          v-model="formModel.password"
          placeholder="请输入密码"
          :maxlength="64"
          show-password
        />
      </wd-form-item>
    </wd-form>
    <view class="auth-submit-button">
      <wd-button type="primary" size="large" :loading="loading" @click="handleLogin" block
        >密码登录</wd-button
      >
    </view>
    <view class="link-row">
      <wd-button variant="text" type="info" @click="openReset">忘记密码</wd-button>
      <wd-button variant="text" type="info" @click="openRegister">注册新账号</wd-button>
    </view>
    <ProfileGuide :model-value="guideVisible" @update:model-value="onGuideToggle" />

    <wd-toast selector="login-method" />
  </view>
</template>

<script setup lang="ts">
import { type FormSchema, useToast } from '@wot-ui/ui'
import { reactive, ref } from 'vue'

import { passwordLogin } from '@/api/auth'
import ProfileGuide from '@/components/ProfileGuide.vue'
import { useProfileGuide } from '@/composables/use-profile-guide'
import { useUserStore } from '@/store/modules/user'
import type { AccountFormModel } from '@/types/auth'
import { createIssueCollector } from '@/utils/auth-form'
import { resolveIdentityType } from '@/utils/identity'

const userStore = useUserStore()
const { visible: guideVisible, afterAuth, onToggle: onGuideToggle } = useProfileGuide()
const toast = useToast('login-method')
const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const formModel = reactive<AccountFormModel>({ target: '', password: '' })
const formSchema: FormSchema = {
  validate(model) {
    const data = model as AccountFormModel
    const form = createIssueCollector<AccountFormModel>()
    form.required('target', data.target, '请输入手机号或邮箱')
    form.required('password', data.password, '请输入密码')
    return form.issues
  },
}
const loading = ref(false)

async function handleLogin() {
  const validation = await formRef.value?.validate()
  if (!validation?.valid) return

  loading.value = true
  try {
    const result = await passwordLogin({
      password: formModel.password,
      target: formModel.target.trim(),
      type: resolveIdentityType(formModel.target.trim()),
    })
    userStore.setLoginResult(result)
    afterAuth(result)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

function openReset() {
  uni.navigateTo({ url: '/pages/login/password-reset' })
}

function openRegister() {
  uni.navigateTo({ url: '/pages/login/register' })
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
.link-row {
  display: flex;
  justify-content: space-between;
  margin-top: 16rpx;
}
</style>
