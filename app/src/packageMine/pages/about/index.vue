<template>
  <view class="page">
    <view class="hero">
      <view class="brand-mark"><text class="brand-mark-text">时</text></view>
      <text class="app-name">{{ config.appName }}</text>
      <text class="app-slogan">{{ slogan }}</text>
    </view>

    <ListCell :items="aboutItems" @select="onSelect" />

    <text class="section">核心功能</text>
    <view class="feature-grid">
      <view v-for="feature in features" :key="feature.title" class="feature-card">
        <wd-icon :name="feature.icon" :size="22" color="#2F7FF0" />
        <text class="feature-title">{{ feature.title }}</text>
      </view>
    </view>

    <text v-if="config.appDesc" class="desc">{{ config.appDesc }}</text>

    <text class="section">开源致谢</text>
    <view class="credit-list">
      <view v-for="credit in credits" :key="credit.name" class="credit-item">
        <text class="credit-name">{{ credit.name }}</text>
        <text class="credit-desc">{{ credit.desc }}</text>
      </view>
    </view>

    <text class="copyright">© 2026 {{ config.appTitle }} · {{ config.appName }}</text>
    <wd-toast selector="about" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { computed } from 'vue'

import ListCell, { type ListCellItem } from '@/components/ListCell.vue'

import { config } from '@/config'

const toast = useToast('about')

const slogan = config.appSlogan.includes('|')
  ? config.appSlogan.split('|').pop()!.trim()
  : config.appSlogan

const versionText = computed(() => `v${config.appVersion}`)
const repoShort = computed(() => config.appRepo.replace(/^https?:\/\//, ''))

const aboutItems: ListCellItem[] = [
  { key: 'version', title: '版本号', value: versionText.value },
  { key: 'license', title: '开源许可', value: 'MIT' },
  { key: 'author', title: '项目作者', value: 'zeMinng' },
  { key: 'repo', title: '源码仓库', value: repoShort.value, link: true, ellipsis: true },
  { key: 'agreement', title: '用户协议', to: '/packageMine/pages/agreement/index?type=user' },
  { key: 'privacy', title: '隐私政策', to: '/packageMine/pages/agreement/index?type=privacy' },
  { key: 'issues', title: '反馈建议', link: true },
  { key: 'update', title: '检查更新', link: true },
]

const features = [
  { icon: 'calendar-line', title: '循环事务与证件到期台账' },
  { icon: 'sync', title: '云端同步，账号多端一致' },
  { icon: 'clock-circle', title: '到期提醒与订阅消息通知' },
  { icon: 'save', title: '事项数据导入导出备份' },
  { icon: 'folder', title: '自定义分类与看板截图分享' },
  { icon: 'bulb', title: '深色模式主题切换' },
]

const credits = [
  { name: 'uni-app', desc: '跨端应用框架' },
  { name: 'Vue 3', desc: '渐进式前端框架' },
  { name: 'wot-ui', desc: '移动端组件库' },
  { name: 'Spring Boot', desc: '后端应用框架' },
  { name: 'RuoYi', desc: '后端权限脚手架' },
]

function onSelect(item: ListCellItem) {
  if (item.key === 'repo') {
    copyRepo()
  } else if (item.key === 'issues') {
    copyIssues()
  } else if (item.key === 'update') {
    showLatest()
  }
}

function copyRepo() {
  if (!config.appRepo) {
    return
  }
  uni.setClipboardData({ data: config.appRepo })
}

function copyIssues() {
  if (!config.appIssues) {
    return
  }
  uni.setClipboardData({ data: config.appIssues })
}

function showLatest() {
  toast.success('当前已是最新版本')
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 24rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;

  .hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 64rpx 0 40rpx;

    .brand-mark {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 112rpx;
      height: 112rpx;
      border-radius: 28rpx;
      background: $tempo-ink;

      .brand-mark-text {
        color: #fff;
        font-size: 56rpx;
        font-weight: 600;
        line-height: 1;
      }
    }

    .app-name {
      margin-top: 24rpx;
      color: $tempo-ink;
      font-size: 36rpx;
      font-weight: 600;
      line-height: 1.4;
    }

    .app-slogan {
      margin-top: 12rpx;
      color: $tempo-ink2;
      font-size: 26rpx;
      line-height: 1.7;
      text-align: center;
    }
  }

  .section {
    display: block;
    margin: 32rpx 8rpx 12rpx;
    color: $tempo-ink3;
    font-size: 24rpx;
    line-height: 1.4;
  }

  .feature-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 20rpx;
  }

  .feature-card {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    padding: 28rpx 24rpx;
    border-radius: 8px;
    background: $tempo-panel;

    .feature-title {
      color: $tempo-ink2;
      font-size: 24rpx;
      line-height: 1.5;
    }
  }

  .desc {
    display: block;
    margin: 32rpx 8rpx;
    color: $tempo-ink2;
    font-size: 26rpx;
    line-height: 1.8;
  }

  .credit-list {
    overflow: hidden;
    border-radius: 8px;
    background: $tempo-panel;
  }

  .credit-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 32rpx;

    & + .credit-item {
      border-top: 1px solid $tempo-line;
    }

    .credit-name {
      color: $tempo-ink;
      font-size: 26rpx;
      font-weight: 500;
    }

    .credit-desc {
      color: $tempo-ink3;
      font-size: 24rpx;
    }
  }

  .copyright {
    display: block;
    margin-top: 8rpx;
    color: $tempo-ink3;
    font-size: 22rpx;
    line-height: 1.7;
    text-align: center;
  }
}
</style>
