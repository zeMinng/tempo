<template>
  <view class="login-page" :style="{ paddingTop: `${statusBarHeight}px` }">
    <!-- 顶部柔光（纯装饰） -->
    <view class="bg-glow" />

    <view class="content">
      <!-- 品牌：字标 + 名称 + 标语 -->
      <view class="brand">
        <view class="brand-mark">
          <text class="brand-mark-text">时</text>
        </view>
        <text class="brand-wordmark">TEMPO</text>
        <text class="brand-title">{{ config.appName }}</text>
        <text class="brand-slogan">{{ slogan }}</text>
        <view class="brand-divider" />
      </view>

      <!-- 操作区 -->
      <view class="actions">
        <!-- #ifdef MP-WEIXIN -->
        <button
          class="login-btn"
          :disabled="loading"
          :loading="loading"
          hover-class="login-btn-hover"
          @click="handleWechatLogin"
        >
          微信一键登录
        </button>
        <text class="login-note">使用微信身份进入，无需注册</text>
        <!-- #endif -->

        <!-- #ifdef H5 -->
        <view class="h5-notice">
          <text class="h5-notice-title">请在微信小程序中登录</text>
          <text class="h5-notice-desc">网页端账号体系开发中</text>
        </view>
        <!-- #endif -->
      </view>
    </view>

    <!-- 底部协议 -->
    <view class="footer">
      <text class="agreement">登录即代表同意《用户协议》与《隐私政策》</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { config } from '@/config'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore(),
  loading = ref(false),
  // 开启自定义导航栏后，需自行避让状态栏
  statusBarHeight = ref(uni.getSystemInfoSync().statusBarHeight ?? 0),
  // 标语可能是「名称 | 文案」的长句，登录页只取文案部分
  slogan = config.appSlogan.includes('|')
    ? config.appSlogan.split('|').pop()!.trim()
    : config.appSlogan

/**
 * 获取微信登录凭证 code（仅小程序端可用）。
 */
function getWechatLoginCode(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.login({
      fail: (err) => reject(err),
      provider: 'weixin',
      success: (res) => {
        if (!res.code) {
          reject(new Error('未获取到微信登录凭证，请重试'))
          return
        }
        resolve(res.code)
      },
    })
    // #endif
    // #ifndef MP-WEIXIN
    reject(new Error('当前环境不支持微信登录'))
    // #endif
  })
}

function redirectToIndex() {
  uni.reLaunch({ url: '/pages/index/index' })
}

/** 登录成功后统一收尾：提示 + 跳转 */
async function finishLogin(code: string) {
  await userStore.loginByWechat(code)
  uni.showToast({ icon: 'success', title: '登录成功' })
  redirectToIndex()
}

/** 登录失败提示：用户取消授权时不打扰 */
function showLoginError(error: unknown) {
  const errMsg = (error as { errMsg?: string })?.errMsg ?? ''
  if (errMsg.includes('cancel')) {
    return
  }
  const message = (error as { message?: string })?.message || '登录失败，请稍后重试'
  uni.showToast({ icon: 'none', title: message })
}

/** 小程序端：微信一键登录 */
async function handleWechatLogin() {
  if (loading.value) {
    return
  }
  loading.value = true
  try {
    const code = await getWechatLoginCode()
    await finishLogin(code)
  } catch (error) {
    showLoginError(error)
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
/* 页面：全屏留白，内容垂直居中，协议贴底 */
.login-page {
  position: relative;
  box-sizing: border-box;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-left: 72rpx;
  padding-right: 72rpx;
  padding-bottom: calc(56rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(56rpx + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, #ffffff 0%, $tempo-bg 78%);
  overflow: hidden;
}

/* 顶部柔光：只用渐变实现，兼容小程序 */
.bg-glow {
  position: absolute;
  top: -320rpx;
  left: 50%;
  width: 900rpx;
  height: 900rpx;
  margin-left: -450rpx;
  pointer-events: none;
  background: radial-gradient(circle, rgba(23, 23, 23, 0.05) 0%, rgba(23, 23, 23, 0) 62%);
}

.content {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-bottom: 96rpx;
}

/* 品牌区 */
.brand {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.brand-mark {
  width: 112rpx;
  height: 112rpx;
  border-radius: 28rpx;
  background: $tempo-ink;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 40rpx;
  box-shadow: 0 12px 32px rgba(23, 23, 23, 0.16);
}

.brand-mark-text {
  color: #ffffff;
  font-size: 56rpx;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 2rpx;
}

.brand-wordmark {
  font-size: 22rpx;
  font-weight: 600;
  color: $tempo-ink3;
  letter-spacing: 8rpx;
  margin-bottom: 18rpx;
}

.brand-title {
  font-size: 52rpx;
  font-weight: 600;
  color: $tempo-ink;
  letter-spacing: 4rpx;
  line-height: 1.3;
}

.brand-slogan {
  display: block;
  width: 100%;
  margin-top: 16rpx;
  font-size: 26rpx;
  color: $tempo-ink2;
  letter-spacing: 1rpx;
  line-height: 1.7;
  text-align: center;
  white-space: normal;
  word-break: break-all;
}

.brand-divider {
  width: 64rpx;
  height: 1px;
  margin-top: 48rpx;
  background: $tempo-line2;
}

/* 操作区 */
.actions {
  width: 100%;
  box-sizing: border-box;
  margin-top: 88rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.login-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  border: none;
  border-radius: $tempo-radius-md;
  background: $tempo-ink;
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 500;
  letter-spacing: 2rpx;
}

.login-btn::after {
  border: none;
}

.login-btn-hover {
  background: #000000;
  opacity: 0.88;
}

.login-btn[disabled] {
  background: $tempo-ink;
  color: #ffffff;
  opacity: 0.55;
}

.login-note {
  margin-top: 28rpx;
  font-size: 22rpx;
  color: $tempo-ink3;
  letter-spacing: 1rpx;
}

/* H5 提示：弱化视觉，只留一行字 */
.h5-notice {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: 40rpx 0;
  border-radius: $tempo-radius-md;
  border: 1px solid $tempo-line2;
  background: rgba(255, 255, 255, 0.6);
}

.h5-notice-title {
  font-size: 28rpx;
  color: $tempo-ink;
  font-weight: 500;
}

.h5-notice-desc {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: $tempo-ink3;
}

/* 底部协议 */
.footer {
  position: relative;
  display: flex;
  justify-content: center;
}

.agreement {
  display: block;
  width: 100%;
  font-size: 22rpx;
  color: $tempo-ink3;
  letter-spacing: 1rpx;
  line-height: 1.7;
  text-align: center;
  white-space: normal;
  word-break: break-all;
}
</style>
