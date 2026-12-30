<template>
  <view class="login-page" :style="{ paddingTop: `${statusBarHeight}px` }">
    <view class="bg-glow" />
    <view class="content">
      <view class="hero">
        <view class="brand">
          <view class="brand-mark" @click="handleBrandClick"
            ><text class="brand-mark-text">时</text></view
          >
          <text class="brand-wordmark">TEMPO</text>
          <text class="brand-title">{{ config.appName }}</text>
          <text class="brand-slogan">{{ config.appSlogan }}</text>
        </view>

        <!-- #ifdef MP-WEIXIN -->
        <wd-button
          custom-class="wechat-login-button"
          type="primary"
          size="large"
          block
          :loading="loading"
          open-type="login"
          @click="handleWechatLogin"
        >
          微信一键登录
        </wd-button>
        <!-- #endif -->
      </view>

      <view class="actions">
        <!-- #ifdef MP-WEIXIN -->
        <wd-divider custom-style="width: 100%;">其他登录方式</wd-divider>
        <!-- #endif -->
        <view class="auth-row">
          <text class="auth-entry" @click="openOtherLogin">账号登录</text>
          <view class="auth-divider" />
          <text class="auth-entry auth-entry--register" @click="openRegister">注册账号</text>
        </view>
        <!-- #ifndef MP-WEIXIN -->
        <text class="login-note">使用手机号或邮箱和密码登录</text>
        <!-- #endif -->
      </view>
    </view>

    <view class="footer">
      <text class="agreement">登录即代表同意《用户协议》与《隐私政策》</text>
    </view>

    <ProfileGuide :model-value="showProfileGuide" @update:model-value="onGuideToggle" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { wechatLogin } from '@/api/auth'
import ProfileGuide from '@/components/ProfileGuide.vue'
import { useProfileGuide } from '@/composables/use-profile-guide'
import { config } from '@/config'
import { useUserStore } from '@/store/modules/user'
const userStore = useUserStore()
const { visible: showProfileGuide, afterAuth, onToggle: onGuideToggle } = useProfileGuide()

const statusBarHeight = ref(uni.getSystemInfoSync().statusBarHeight ?? 0)

function getWechatLoginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.login({
      provider: 'weixin',
      success: (res) =>
        res.code ? resolve(res.code) : reject(new Error('未获取到微信登录凭证，请重试')),
      fail: reject,
    })
    // #endif
    // #ifndef MP-WEIXIN
    reject(new Error('当前环境不支持微信登录'))
    // #endif
  })
}

const loading = ref(false)
async function handleWechatLogin() {
  if (loading.value) return
  loading.value = true
  try {
    const res = await wechatLogin(await getWechatLoginCode())
    userStore.setLoginResult(res)
    afterAuth(res)
  } catch (error) {
    const err = error as { errMsg?: string; message?: string }
    if (err.errMsg?.includes('cancel')) return
    uni.showToast({ icon: 'none', title: err.message || '登录失败，请稍后重试' })
  } finally {
    loading.value = false
  }
}

function openOtherLogin() {
  uni.navigateTo({ url: '/pages/login/account' })
}

function openRegister() {
  uni.navigateTo({ url: '/pages/login/register' })
}

function handleBrandClick() {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<style lang="scss" scoped>
.login-page {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 0 72rpx calc(56rpx + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, #fff 0%, $tempo-bg 78%);
  overflow: hidden;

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
    width: 100%;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    padding-bottom: 48rpx;

    .hero {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;

      .brand {
        display: flex;
        flex-direction: column;
        align-items: center;

        .brand-mark {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 112rpx;
          height: 112rpx;
          margin-bottom: 40rpx;
          border-radius: 28rpx;
          background: $tempo-ink;
          box-shadow: 0 12px 32px rgba(23, 23, 23, 0.16);

          .brand-mark-text {
            color: #fff;
            font-size: 56rpx;
            font-weight: 600;
            line-height: 1;
          }
        }

        .brand-wordmark {
          margin-bottom: 18rpx;
          color: $tempo-ink3;
          font-size: 22rpx;
          font-weight: 600;
          letter-spacing: 8rpx;
        }

        .brand-title {
          color: $tempo-ink;
          font-size: 52rpx;
          font-weight: 600;
          letter-spacing: 4rpx;
          line-height: 1.3;
        }

        .brand-slogan {
          margin-top: 16rpx;
          color: $tempo-ink2;
          font-size: 26rpx;
          line-height: 1.7;
          text-align: center;
        }
      }

      :deep(.wechat-login-button) {
        margin-top: 88rpx;
      }
    }

    .actions {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      margin-top: auto;

      .auth-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 32rpx;
        width: 100%;

        .auth-entry {
          color: $tempo-ink;
          font-size: 28rpx;
          font-weight: 500;

          &--register {
            color: $tempo-ink2;
            font-weight: 400;
          }
        }

        .auth-divider {
          width: 1px;
          height: 28rpx;
          background: $tempo-line2;
        }
      }

      .login-note {
        margin-top: 20rpx;
        color: $tempo-ink3;
        font-size: 22rpx;
        text-align: center;
      }
    }
  }

  .footer {
    position: relative;
    display: flex;
    justify-content: center;

    .agreement {
      width: 100%;
      color: $tempo-ink3;
      font-size: 22rpx;
      line-height: 1.7;
      text-align: center;
    }
  }
}
</style>
