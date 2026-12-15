<template>
  <div class="login">
    <div class="login-box">
      <div class="brand-head">
        <div class="brand-mark" aria-hidden="true">时</div>
        <div class="brand-wordmark">{{ wordmark }}</div>
        <h1 class="brand-title">{{ appName }} · 运营控制台</h1>
        <p class="brand-slogan">{{ slogan }}</p>
      </div>

      <el-form ref="loginRef" :model="loginForm" :rules="loginRules" class="login-form">
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            type="text"
            size="large"
            auto-complete="username"
            placeholder="管理员账号"
          >
            <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            size="large"
            show-password
            auto-complete="current-password"
            placeholder="登录密码"
            @keyup.enter="handleLogin"
          >
            <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="code" v-if="captchaEnabled">
          <div class="captcha-row">
            <el-input
              v-model="loginForm.code"
              size="large"
              auto-complete="off"
              placeholder="验证码"
              @keyup.enter="handleLogin"
            >
              <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
            </el-input>
            <button type="button" class="login-code" title="点击刷新验证码" @click="getCode">
              <img v-if="codeUrl" :src="codeUrl" alt="验证码" class="login-code-img" />
            </button>
          </div>
        </el-form-item>
        <div class="login-options">
          <el-checkbox v-model="loginForm.rememberMe">记住密码</el-checkbox>
          <router-link v-if="register" class="link-type register-link" :to="'/register'">注册账号</router-link>
        </div>
        <el-form-item class="submit-item">
          <el-button
            :loading="loading"
            size="large"
            type="primary"
            class="login-btn"
            @click.prevent="handleLogin"
          >
            <span v-if="!loading">登 录</span>
            <span v-else>登录中...</span>
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="el-login-footer">
      <span>{{ footerContent }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getCodeImg } from "@/api/login"
import Cookies from "js-cookie"
import { encrypt, decrypt } from "@/utils/jsencrypt"
import useUserStore from '@/store/modules/user'
import defaultSettings from '@/settings'
import type { LoginForm } from '@/types/api/login'

const title = import.meta.env.VITE_APP_TITLE || 'Tempo'
const appName = import.meta.env.VITE_APP_NAME || '时序'
const rawSlogan = import.meta.env.VITE_APP_SLOGAN || '让生活有序，让提醒恰时。'
const slogan = rawSlogan.includes('|') ? rawSlogan.split('|').pop()!.trim() : rawSlogan
const wordmark = title.toUpperCase()
const footerContent = defaultSettings.footerContent

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()
const { proxy } = getCurrentInstance()!

const loginForm = ref<LoginForm>({
  username: "admin",
  password: "admin123",
  rememberMe: false,
  code: "",
  uuid: ""
})

const loginRules = {
  username: [{ required: true, trigger: "blur", message: "请输入您的账号" }],
  password: [{ required: true, trigger: "blur", message: "请输入您的密码" }],
  code: [{ required: true, trigger: "change", message: "请输入验证码" }]
}

const codeUrl = ref("")
const loading = ref(false)
const captchaEnabled = ref(true)
const register = ref(false)
const redirect = ref<string | undefined>(undefined)

watch(route, (newRoute: any) => {
  redirect.value = (newRoute.query && newRoute.query.redirect) as string | undefined
}, { immediate: true })

function handleLogin(): void {
  proxy.$refs.loginRef.validate((valid: boolean) => {
    if (valid) {
      loading.value = true
      if (loginForm.value.rememberMe) {
        Cookies.set("username", loginForm.value.username, { expires: 30 })
        Cookies.set("password", encrypt(loginForm.value.password), { expires: 30 })
        Cookies.set("rememberMe", String(loginForm.value.rememberMe), { expires: 30 })
      } else {
        Cookies.remove("username")
        Cookies.remove("password")
        Cookies.remove("rememberMe")
      }
      userStore.login(loginForm.value).then(() => {
        const query = route.query
        const otherQueryParams = Object.keys(query).reduce((acc: Record<string, any>, cur) => {
          if (cur !== "redirect") {
            acc[cur] = query[cur]
          }
          return acc
        }, {})
        router.push({ path: redirect.value || "/", query: otherQueryParams })
      }).catch(() => {
        loading.value = false
        if (captchaEnabled.value) {
          getCode()
        }
      })
    }
  })
}

function getCode(): void {
  getCodeImg().then(res => {
    captchaEnabled.value = res.captchaEnabled === undefined ? true : res.captchaEnabled
    if (captchaEnabled.value) {
      codeUrl.value = "data:image/gif;base64," + res.img
      loginForm.value.uuid = res.uuid
    }
  })
}

function getCookie(): void {
  const username = Cookies.get("username")
  const password = Cookies.get("password")
  const rememberMe = Cookies.get("rememberMe")
  loginForm.value = {
    username: username === undefined ? loginForm.value.username : username,
    password: password === undefined ? loginForm.value.password : decrypt(password),
    rememberMe: rememberMe === undefined ? false : Boolean(rememberMe)
  }
}

getCode()
getCookie()
</script>

<style lang='scss' scoped>
.login {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 100%;
  padding: 32px 16px 64px;
  background-color: var(--tempo-bg, #f7f7f7);
}

.login-box {
  width: 100%;
  max-width: 396px;
}

.brand-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 28px;
  text-align: center;
}

.brand-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: var(--tempo-ink, #171717);
  color: #ffffff;
  font-size: 22px;
  font-weight: 600;
  line-height: 1;
}

.brand-wordmark {
  margin-bottom: 6px;
  color: var(--tempo-ink3, #9a9a97);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 3px;
}

.brand-title {
  margin: 0;
  color: var(--tempo-ink, #171717);
  font-size: 22px;
  font-weight: 600;
  line-height: 1.3;
}

.brand-slogan {
  margin: 6px 0 0;
  color: var(--tempo-ink2, #5c5c5a);
  font-size: 13px;
  line-height: 1.5;
}

.login-form {
  border-radius: 8px;
  background: var(--tempo-panel, #ffffff);
  border: 1px solid var(--tempo-line, #ececea);
  padding: 28px 26px 22px;

  .el-input {
    height: 40px;
  }

  .input-icon {
    height: 38px;
    width: 14px;
    color: var(--tempo-ink3, #9a9a97);
  }
}

.captcha-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;

  .el-input {
    flex: 1;
  }
}

.login-code {
  flex-shrink: 0;
  width: 112px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--tempo-line2, #e2e2df);
  border-radius: 4px;
  background: #fafaf9;
  overflow: hidden;
  cursor: pointer;
}

.login-code-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.login-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: -2px 0 18px;
}

.register-link {
  font-size: 13px;
}

.submit-item {
  margin-bottom: 0;
}

.login-btn {
  width: 100%;
  height: 42px;
  font-weight: 500;
}

.el-login-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40px;
  line-height: 40px;
  text-align: center;
  color: var(--tempo-ink3, #9a9a97);
  font-size: 12px;
}

html.dark .login {
  background-color: var(--el-bg-color);

  .brand-mark {
    background: #f5f5f4;
    color: #171717;
  }

  .brand-title {
    color: var(--el-text-color-primary);
  }

  .brand-slogan {
    color: var(--el-text-color-secondary);
  }

  .login-form {
    background: var(--el-bg-color-overlay);
    border-color: var(--el-border-color);
  }

  .login-code {
    background: var(--el-bg-color);
    border-color: var(--el-border-color);
  }
}
</style>
