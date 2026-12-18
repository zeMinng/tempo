<template>
  <view class="page">
    <text class="section">已绑定方式</text>
    <ListCell :items="identityItems" @select="onIdentitySelect" />

    <view class="tabs-wrap">
      <wd-tabs v-model="activeTab" color="#171717" inactive-color="#9a9a97" line-theme="underline">
        <wd-tab title="绑定手机/邮箱" name="bind">
          <view class="panel">
            <text class="panel-desc">绑定新的手机号或邮箱，用于登录与找回账号</text>
            <wd-form
              custom-class="form-card"
              ref="bindFormRef"
              :model="bindModel"
              :schema="bindSchema"
              error-type="message"
              size="large"
              border
              center
            >
              <wd-form-item prop="target" title="账号" required>
                <wd-input
                  custom-class="auth-input"
                  v-model="bindModel.target"
                  placeholder="手机号或邮箱"
                  :maxlength="254"
                  clearable
                />
              </wd-form-item>
              <wd-form-item prop="code" title="验证码" required>
                <wd-input
                  custom-class="auth-input"
                  v-model="bindModel.code"
                  placeholder="6 位验证码"
                  :maxlength="6"
                  type="number"
                >
                  <template #suffix>
                    <wd-button
                      size="small"
                      variant="plain"
                      type="info"
                      :disabled="bindSending || bindSec > 0"
                      @click="sendBindCode"
                    >
                      {{ bindSec > 0 ? `${bindSec}s` : '获取验证码' }}
                    </wd-button>
                  </template>
                </wd-input>
              </wd-form-item>
            </wd-form>
            <view class="panel-action">
              <wd-button type="primary" size="large" block :loading="binding" @click="bind">
                验证并绑定
              </wd-button>
            </view>
          </view>
        </wd-tab>

        <wd-tab title="设置登录密码" name="password">
          <view class="panel">
            <text class="panel-desc">为当前账号设置独立密码，便于账号密码登录</text>
            <wd-form
              custom-class="form-card"
              ref="pwdFormRef"
              :model="passwordModel"
              :schema="pwdSchema"
              error-type="message"
              size="large"
              border
              center
            >
              <wd-form-item prop="target" title="账号" required>
                <wd-input
                  custom-class="auth-input"
                  v-model="passwordModel.target"
                  placeholder="手机号或邮箱"
                  :maxlength="254"
                  clearable
                />
              </wd-form-item>
              <wd-form-item prop="code" title="验证码" required>
                <wd-input
                  custom-class="auth-input"
                  v-model="passwordModel.code"
                  placeholder="6 位验证码"
                  :maxlength="6"
                  type="number"
                >
                  <template #suffix>
                    <wd-button
                      size="small"
                      variant="plain"
                      type="info"
                      :disabled="pwdSending || pwdSec > 0"
                      @click="sendPasswordCode"
                    >
                      {{ pwdSec > 0 ? `${pwdSec}s` : '获取验证码' }}
                    </wd-button>
                  </template>
                </wd-input>
              </wd-form-item>
              <wd-form-item prop="password" title="新密码" required>
                <wd-input
                  custom-class="auth-input"
                  v-model="passwordModel.password"
                  placeholder="8–64 个字符"
                  :maxlength="64"
                  show-password
                />
              </wd-form-item>
              <wd-form-item prop="confirmPassword" title="确认密码" required>
                <wd-input
                  custom-class="auth-input"
                  v-model="passwordModel.confirmPassword"
                  placeholder="再次输入密码"
                  :maxlength="64"
                  show-password
                />
              </wd-form-item>
            </wd-form>
            <view class="panel-action">
              <wd-button
                type="primary"
                size="large"
                block
                :loading="savingPassword"
                @click="savePassword"
              >
                验证并设置密码
              </wd-button>
            </view>
          </view>
        </wd-tab>
      </wd-tabs>
    </view>

    <text class="footnote">绑定后，微信、手机号和邮箱都会登录到当前账号。</text>
    <wd-toast selector="security" />
  </view>
</template>

<script setup lang="ts">
import { type FormSchema, useToast } from '@wot-ui/ui'
import { computed, onMounted, reactive, ref } from 'vue'

import {
  type AppIdentity,
  bindIdentity,
  bindWechat,
  getIdentities,
  sendAuthCode,
  setPassword,
} from '@/api/auth'
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'
import { useCountdown } from '@/composables/use-countdown'
import { resolveIdentityType } from '@/utils/identity'

const toast = useToast('security')
const identities = ref<AppIdentity[]>([])
const activeTab = ref('bind')

// 绑定新方式
const bindFormRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const bindModel = reactive({ target: '', code: '' })
const bindCode = useCountdown()
const bindSec = bindCode.countdown
const bindSending = bindCode.sending
const binding = ref(false)

// 设置登录密码
const pwdFormRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const passwordModel = reactive({ target: '', code: '', password: '', confirmPassword: '' })
const pwdCode = useCountdown()
const pwdSec = pwdCode.countdown
const pwdSending = pwdCode.sending
const savingPassword = ref(false)

const bindingWechat = ref(false)

const phone = computed(() => identities.value.find((item) => item.type === 'PHONE'))
const email = computed(() => identities.value.find((item) => item.type === 'EMAIL'))
const wechat = computed(() => identities.value.find((item) => item.type === 'WECHAT'))
const phoneValue = computed(() => (phone.value?.bound ? phone.value.maskedValue : '未绑定'))
const emailValue = computed(() => (email.value?.bound ? email.value.maskedValue : '未绑定'))

const identityItems = computed<ListCellItem[]>(() => [
  {
    key: 'WECHAT',
    title: '微信',
    value: wechat.value?.bound ? '已绑定' : '未绑定',
    link: !wechat.value?.bound,
  },
  { key: 'PHONE', title: '手机号', value: phoneValue.value },
  { key: 'EMAIL', title: '邮箱', value: emailValue.value },
])

const bindSchema: FormSchema = {
  validate(model) {
    const issues = []
    if (!String(model.target ?? '').trim())
      issues.push({ path: ['target'], message: '请输入手机号或邮箱' })
    if (!String(model.code ?? '').trim()) issues.push({ path: ['code'], message: '请输入验证码' })
    return issues
  },
}

const pwdSchema: FormSchema = {
  validate(model) {
    const issues = []
    if (!String(model.target ?? '').trim())
      issues.push({ path: ['target'], message: '请输入手机号或邮箱' })
    if (!String(model.code ?? '').trim()) issues.push({ path: ['code'], message: '请输入验证码' })
    if (!String(model.password ?? '')) issues.push({ path: ['password'], message: '请输入密码' })
    if (!String(model.confirmPassword ?? '')) {
      issues.push({ path: ['confirmPassword'], message: '请再次输入密码' })
    } else if (model.password !== model.confirmPassword) {
      issues.push({ path: ['confirmPassword'], message: '两次输入的密码不一致' })
    }
    return issues
  },
}

async function refresh() {
  identities.value = await getIdentities()
}

async function sendBindCode() {
  if (!bindModel.target.trim()) {
    toast.info('请输入手机号或邮箱')
    return
  }
  bindSending.value = true
  try {
    await sendAuthCode(resolveIdentityType(bindModel.target.trim()), bindModel.target.trim())
    bindCode.start()
    toast.success('验证码已发送')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '验证码发送失败')
  } finally {
    bindSending.value = false
  }
}

async function bind() {
  const validation = await bindFormRef.value?.validate()
  if (!validation?.valid) return

  binding.value = true
  try {
    await bindIdentity({
      code: bindModel.code.trim(),
      target: bindModel.target.trim(),
      type: resolveIdentityType(bindModel.target.trim()),
    })
    bindModel.target = ''
    bindModel.code = ''
    await refresh()
    toast.success('绑定成功')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '绑定失败')
  } finally {
    binding.value = false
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

async function handleWechat() {
  if (wechat.value?.bound || bindingWechat.value) {
    return
  }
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
  if (!passwordModel.target.trim()) {
    toast.info('请输入手机号或邮箱')
    return
  }
  pwdSending.value = true
  try {
    await sendAuthCode(
      resolveIdentityType(passwordModel.target.trim()),
      passwordModel.target.trim(),
    )
    pwdCode.start()
    toast.success('验证码已发送')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '验证码发送失败')
  } finally {
    pwdSending.value = false
  }
}

async function savePassword() {
  const validation = await pwdFormRef.value?.validate()
  if (!validation?.valid) return

  savingPassword.value = true
  try {
    await setPassword({
      code: passwordModel.code.trim(),
      password: passwordModel.password,
      target: passwordModel.target.trim(),
      type: resolveIdentityType(passwordModel.target.trim()),
    })
    passwordModel.target = ''
    passwordModel.code = ''
    passwordModel.password = ''
    passwordModel.confirmPassword = ''
    toast.success('密码已设置')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '密码设置失败')
  } finally {
    savingPassword.value = false
  }
}

function onIdentitySelect(item: ListCellItem) {
  if (item.key === 'WECHAT') {
    handleWechat()
  }
}

onMounted(() => {
  refresh().catch(() => toast.error('账号信息加载失败'))
})
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 24rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;

  .section {
    display: block;
    margin: 32rpx 8rpx 12rpx;
    color: $tempo-ink3;
    font-size: 24rpx;
    line-height: 1.4;
  }

  .section:first-child {
    margin-top: 8rpx;
  }

  .tabs-wrap {
    margin-top: 24rpx;
    --wot-tabs-nav-bg: transparent;
  }

  .panel {
    margin-top: 24rpx;
    padding: 28rpx 32rpx;
    background: $tempo-panel;
    border-radius: 16rpx;
    overflow: hidden;
  }

  .panel-desc {
    display: block;
    margin-bottom: 8rpx;
    color: $tempo-ink3;
    font-size: 24rpx;
    line-height: 1.6;
  }

  :deep(.form-card) {
    overflow: hidden;
    background: transparent;
  }

  :deep(.auth-input) {
    padding: 0;
  }

  .panel-action {
    margin-top: 28rpx;
  }

  .footnote {
    display: block;
    margin-top: 40rpx;
    color: $tempo-ink3;
    font-size: 22rpx;
    line-height: 1.7;
    text-align: center;
  }
}
</style>
