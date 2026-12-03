<template>
  <view class="page">
    <text class="section">已绑定方式</text>
    <view class="group">
      <wd-cell-group size="large">
        <wd-cell
          title="微信"
          :value="wechat?.bound ? '已绑定' : '未绑定'"
          :is-link="!wechat?.bound"
          @click="handleWechat"
        />
        <wd-cell border title="手机号" :value="phoneValue" />
        <wd-cell border title="邮箱" :value="emailValue" />
      </wd-cell-group>
    </view>

    <text class="section">绑定新方式</text>
    <wd-form custom-class="group" :model="bindModel" size="large" border center>
      <wd-form-item title="账号" required>
        <wd-input
          v-model="bindModel.target"
          placeholder="手机号或邮箱"
          :maxlength="254"
          clearable
        />
      </wd-form-item>
      <wd-form-item title="验证码" required>
        <wd-input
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
              :disabled="sending || countdown > 0"
              @click="sendBindCode"
            >
              {{ countdown ? `${countdown}s` : '获取验证码' }}
            </wd-button>
          </template>
        </wd-input>
      </wd-form-item>
    </wd-form>
    <view class="submit">
      <wd-button type="primary" size="large" block :loading="saving" @click="bind">
        验证并绑定
      </wd-button>
    </view>

    <text class="section">设置登录密码</text>
    <wd-form custom-class="group" :model="passwordModel" size="large" border center>
      <wd-form-item title="账号" required>
        <wd-input
          v-model="passwordModel.target"
          placeholder="手机号或邮箱"
          :maxlength="254"
          clearable
        />
      </wd-form-item>
      <wd-form-item title="验证码" required>
        <wd-input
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
              :disabled="passwordSending || passwordCountdown > 0"
              @click="sendPasswordCode"
            >
              {{ passwordCountdown ? `${passwordCountdown}s` : '获取验证码' }}
            </wd-button>
          </template>
        </wd-input>
      </wd-form-item>
      <wd-form-item title="新密码" required>
        <wd-input
          v-model="passwordModel.password"
          placeholder="8–64 个字符"
          :maxlength="64"
          show-password
        />
      </wd-form-item>
      <wd-form-item title="确认密码" required>
        <wd-input
          v-model="passwordModel.confirmPassword"
          placeholder="再次输入密码"
          :maxlength="64"
          show-password
        />
      </wd-form-item>
    </wd-form>
    <view class="submit">
      <wd-button type="primary" size="large" block :loading="savingPassword" @click="savePassword">
        验证并设置密码
      </wd-button>
    </view>

    <text class="footnote">绑定后，微信、手机号和邮箱都会登录到当前账号。</text>
    <wd-toast selector="security" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'

import {
  type AppIdentity,
  bindIdentity,
  bindWechat,
  getIdentities,
  sendAuthCode,
  setPassword,
} from '@/api/auth'
import { resolveIdentityType } from '@/utils/identity'

const toast = useToast('security')
const identities = ref<AppIdentity[]>([])
const bindModel = reactive({ target: '', code: '' })
const passwordModel = reactive({ target: '', code: '', password: '', confirmPassword: '' })
const countdown = ref(0)
const sending = ref(false)
const saving = ref(false)
const bindingWechat = ref(false)
const passwordCountdown = ref(0)
const passwordSending = ref(false)
const savingPassword = ref(false)
let timer: ReturnType<typeof setInterval> | undefined = undefined
let passwordTimer: ReturnType<typeof setInterval> | undefined = undefined

const phone = computed(() => identities.value.find((item) => item.type === 'PHONE'))
const email = computed(() => identities.value.find((item) => item.type === 'EMAIL'))
const wechat = computed(() => identities.value.find((item) => item.type === 'WECHAT'))
const phoneValue = computed(() => (phone.value?.bound ? phone.value.maskedValue : '未绑定'))
const emailValue = computed(() => (email.value?.bound ? email.value.maskedValue : '未绑定'))

async function refresh() {
  identities.value = await getIdentities()
}

function startCountdown(target: typeof countdown) {
  target.value = 60
  const tick = setInterval(() => {
    if (target.value > 0) {
      target.value -= 1
    } else {
      clearInterval(tick)
    }
  }, 1000)
  return tick
}

async function sendBindCode() {
  if (!bindModel.target.trim()) {
    toast.info('请输入手机号或邮箱')
    return
  }
  sending.value = true
  try {
    await sendAuthCode(resolveIdentityType(bindModel.target.trim()), bindModel.target.trim())
    timer = startCountdown(countdown)
    toast.success('验证码已发送')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '验证码发送失败')
  } finally {
    sending.value = false
  }
}

async function bind() {
  if (!bindModel.target.trim() || !bindModel.code.trim()) {
    toast.info('请填写账号和验证码')
    return
  }
  saving.value = true
  try {
    await bindIdentity(
      resolveIdentityType(bindModel.target.trim()),
      bindModel.target.trim(),
      bindModel.code.trim(),
    )
    bindModel.target = ''
    bindModel.code = ''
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
  passwordSending.value = true
  try {
    await sendAuthCode(
      resolveIdentityType(passwordModel.target.trim()),
      passwordModel.target.trim(),
    )
    passwordTimer = startCountdown(passwordCountdown)
    toast.success('验证码已发送')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '验证码发送失败')
  } finally {
    passwordSending.value = false
  }
}

async function savePassword() {
  if (!passwordModel.target.trim() || !passwordModel.code.trim() || !passwordModel.password) {
    toast.info('请填写账号、验证码和密码')
    return
  }
  if (passwordModel.password !== passwordModel.confirmPassword) {
    toast.info('两次输入的密码不一致')
    return
  }
  savingPassword.value = true
  try {
    await setPassword(
      resolveIdentityType(passwordModel.target.trim()),
      passwordModel.target.trim(),
      passwordModel.code.trim(),
      passwordModel.password,
    )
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

onMounted(() => {
  refresh().catch(() => toast.error('账号信息加载失败'))
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
  if (passwordTimer) {
    clearInterval(passwordTimer)
  }
})
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 24rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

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

:deep(.group) {
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}

.submit {
  margin-top: 24rpx;
}

.footnote {
  display: block;
  margin-top: 40rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.7;
  text-align: center;
}
</style>