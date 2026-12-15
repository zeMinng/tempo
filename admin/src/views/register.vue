<template>
  <div class="register">
    <div class="register-box">
      <div class="brand-head">
        <div class="brand-mark" aria-hidden="true">时</div>
        <div class="brand-wordmark">{{ wordmark }}</div>
        <h1 class="brand-title">注册管理员账号</h1>
      </div>

      <el-form ref="registerRef" :model="registerForm" :rules="registerRules" class="register-form">
        <el-form-item prop="username">
          <el-input
            v-model="registerForm.username"
            type="text"
            size="large"
            auto-complete="username"
            placeholder="账号（2–20 个字符）"
          >
            <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password" :rules="registerPwdValidator">
          <el-input
            v-model="registerForm.password"
            type="password"
            size="large"
            show-password
            auto-complete="new-password"
            placeholder="密码"
            @keyup.enter="handleRegister"
          >
            <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            size="large"
            show-password
            auto-complete="new-password"
            placeholder="确认密码"
            @keyup.enter="handleRegister"
          >
            <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="code" v-if="captchaEnabled">
          <div class="captcha-row">
            <el-input
              size="large"
              v-model="registerForm.code"
              auto-complete="off"
              placeholder="验证码"
              @keyup.enter="handleRegister"
            >
              <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
            </el-input>
            <button type="button" class="register-code" title="点击刷新验证码" @click="getCode">
              <img v-if="codeUrl" :src="codeUrl" alt="验证码" class="register-code-img" />
            </button>
          </div>
        </el-form-item>
        <el-form-item class="submit-item">
          <el-button
            :loading="loading"
            size="large"
            type="primary"
            class="register-btn"
            @click.prevent="handleRegister"
          >
            <span v-if="!loading">注 册</span>
            <span v-else>注册中...</span>
          </el-button>
          <div class="back-login">
            <router-link class="link-type" :to="'/login'">使用已有账户登录</router-link>
          </div>
        </el-form-item>
      </el-form>
    </div>

    <div class="el-register-footer">
      <span>{{ footerContent }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessageBox } from "element-plus"
import { getCodeImg, register } from "@/api/login"
import defaultSettings from '@/settings'
import { usePasswordRule } from "@/utils/passwordRule"
import type { RegisterForm } from '@/types/api/login'

const title = import.meta.env.VITE_APP_TITLE || 'Tempo'
const wordmark = title.toUpperCase()
const footerContent = defaultSettings.footerContent
const router = useRouter()
const { proxy } = getCurrentInstance()!
const { registerPwdValidator } = usePasswordRule()

const registerForm = ref<RegisterForm>({
  username: "",
  password: "",
  confirmPassword: "",
  code: "",
  uuid: ""
})

const equalToPassword = (rule: any, value: string, callback: (error?: Error) => void): void => {
  if (registerForm.value.password !== value) {
    callback(new Error("两次输入的密码不一致"))
  } else {
    callback()
  }
}

const registerRules = {
  username: [
    { required: true, trigger: "blur", message: "请输入您的账号" },
    { min: 2, max: 20, message: "用户账号长度必须介于 2 和 20 之间", trigger: "blur" }
  ],
  confirmPassword: [
    { required: true, trigger: "blur", message: "请再次输入您的密码" },
    { required: true, validator: equalToPassword, trigger: "blur" }
  ],
  code: [{ required: true, trigger: "change", message: "请输入验证码" }]
}

const codeUrl = ref<string>("")
const loading = ref<boolean>(false)
const captchaEnabled = ref<boolean>(true)

function handleRegister(): void {
  proxy.$refs.registerRef.validate((valid: boolean) => {
    if (valid) {
      loading.value = true
      register(registerForm.value).then(() => {
        const username = registerForm.value.username
        ElMessageBox.alert(`您的账号 ${username} 注册成功。`, "系统提示", {
          type: "success",
        }).then(() => {
          router.push("/login")
        }).catch(() => {})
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
      registerForm.value.uuid = res.uuid
    }
  })
}

getCode()
</script>

<style lang='scss' scoped>
.register {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 100%;
  padding: 32px 16px 64px;
  background-color: var(--tempo-bg, #f7f7f7);
}

.register-box {
  width: 100%;
  max-width: 396px;
}

.brand-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 24px;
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
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
}

.register-form {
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

.register-code {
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

.register-code-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.submit-item {
  margin-bottom: 0;
}

.register-btn {
  width: 100%;
  height: 42px;
  font-weight: 500;
}

.back-login {
  width: 100%;
  margin-top: 14px;
  text-align: right;
  font-size: 13px;
}

.el-register-footer {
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

html.dark .register {
  background-color: var(--el-bg-color);

  .brand-mark {
    background: #f5f5f4;
    color: #171717;
  }

  .brand-title {
    color: var(--el-text-color-primary);
  }

  .register-form {
    background: var(--el-bg-color-overlay);
    border-color: var(--el-border-color);
  }

  .register-code {
    background: var(--el-bg-color);
    border-color: var(--el-border-color);
  }
}
</style>
