<template>
  <div class="lock-container">
    <div class="lock-time">{{ currentTime }}</div>
    <div class="lock-date">{{ currentDate }}</div>

    <div class="lock-card">
      <div class="avatar-wrap">
        <img :src="userStore.avatar" class="lock-avatar" @error="onAvatarError" />
      </div>
      <div class="lock-username">{{ userStore.nickName }}</div>
      <div class="lock-hint">系统已锁定，请输入登录密码解锁</div>

      <div class="input-wrap" :class="{ shake: isShaking }">
        <input
          ref="passwordInput"
          v-model="password"
          type="password"
          placeholder="请输入登录密码"
          class="lock-input"
          autocomplete="current-password"
          @keydown.enter="handleUnlock"
        />
        <button type="button" class="unlock-btn" :disabled="loading" @click="handleUnlock">
          <span v-if="!loading">解锁</span>
          <span v-else>...</span>
        </button>
      </div>

      <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>

      <div class="lock-footer">
        <a href="javascript:;" @click="goLogin">退出重新登录</a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import useUserStore from '@/store/modules/user'
import useLockStore from '@/store/modules/lock'
import { unlockScreen } from '@/api/login'
import defAva from '@/assets/images/profile.jpg'

const router = useRouter()
const userStore = useUserStore()
const lockStore = useLockStore()

const password = ref<string>('')
const loading = ref<boolean>(false)
const errorMsg = ref<string>('')
const isShaking = ref<boolean>(false)
const currentTime = ref<string>('')
const currentDate = ref<string>('')
const passwordInput = ref<HTMLInputElement | null>(null)

let timer: ReturnType<typeof setInterval> | null = null

const onAvatarError = (e: Event) => {
  (e.target as HTMLImageElement).src = defAva
}

const startClock = () => {
  const update = () => {
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    currentTime.value = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
    const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    currentDate.value = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · ${days[now.getDay()]}`
  }
  update()
  timer = setInterval(update, 1000)
}

const handleUnlock = async () => {
  if (!password.value) {
    showError('请输入密码')
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    await unlockScreen(password.value)
    const lockPath = lockStore.lockPath
    lockStore.unlockScreen()
    router.replace(lockPath)
  } catch (err: any) {
    const msg = err?.message || String(err)
    showError(msg)
    password.value = ''
    nextTick(() => passwordInput.value?.focus())
  } finally {
    loading.value = false
  }
}

const showError = (msg: string) => {
  errorMsg.value = msg
  isShaking.value = true
  setTimeout(() => { isShaking.value = false }, 500)
}

const goLogin = () => {
  lockStore.unlockScreen()
  userStore.logOut().then(() => {
    router.push('/login')
  })
}

onMounted(() => {
  startClock()
  nextTick(() => passwordInput.value?.focus())
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.lock-container {
  position: fixed;
  inset: 0;
  background-color: var(--tempo-bg, #f7f7f7);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  z-index: 9999;
}

.lock-time {
  font-size: 56px;
  font-weight: 600;
  color: var(--tempo-ink, #171717);
  letter-spacing: 2px;
  line-height: 1.1;
  margin-bottom: 8px;
  font-variant-numeric: tabular-nums;
}

.lock-date {
  font-size: 14px;
  color: var(--tempo-ink3, #9a9a97);
  margin-bottom: 32px;
}

.lock-card {
  width: 100%;
  max-width: 360px;
  background: var(--tempo-panel, #ffffff);
  border: 1px solid var(--tempo-line, #ececea);
  border-radius: 8px;
  padding: 32px 28px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-wrap {
  margin-bottom: 14px;
}

.lock-avatar {
  width: 64px;
  height: 64px;
  border-radius: 10px;
  border: 1px solid var(--tempo-line2, #e2e2df);
  object-fit: cover;
  display: block;
}

.lock-username {
  color: var(--tempo-ink, #171717);
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}

.lock-hint {
  color: var(--tempo-ink3, #9a9a97);
  font-size: 13px;
  margin-bottom: 22px;
}

.input-wrap {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fafaf9;
  border: 1px solid var(--tempo-line2, #e2e2df);
  border-radius: 6px;
  padding: 4px 4px 4px 12px;
  transition: border-color 0.2s;
}

.input-wrap:focus-within {
  border-color: var(--tempo-ink, #171717);
  background: #ffffff;
}

.input-wrap.shake {
  animation: shake 0.45s ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  50% { transform: translateX(6px); }
  75% { transform: translateX(-4px); }
}

.lock-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  color: var(--tempo-ink, #171717);
  font-size: 14px;
  padding: 8px 0;
}

.lock-input::placeholder {
  color: var(--tempo-ink3, #9a9a97);
}

.unlock-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 4px;
  background: var(--tempo-ink, #171717);
  border: none;
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.2s;
}

.unlock-btn:hover:not(:disabled) {
  opacity: 0.86;
}

.unlock-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.error-msg {
  margin-top: 12px;
  color: var(--tempo-red, #e5483b);
  font-size: 12px;
  text-align: center;
}

.lock-footer {
  margin-top: 20px;
}

.lock-footer a {
  color: var(--tempo-ink3, #9a9a97);
  font-size: 12px;
  text-decoration: none;
}

.lock-footer a:hover {
  color: var(--tempo-ink, #171717);
}

html.dark .lock-container {
  background-color: var(--el-bg-color);
}

html.dark .lock-time,
html.dark .lock-username {
  color: var(--el-text-color-primary);
}

html.dark .lock-card {
  background: var(--el-bg-color-overlay);
  border-color: var(--el-border-color);
}

html.dark .input-wrap {
  background: var(--el-bg-color);
  border-color: var(--el-border-color);
}

html.dark .lock-input {
  color: var(--el-text-color-primary);
}

html.dark .unlock-btn {
  background: #e5e5e3;
  color: #171717;
}
</style>
