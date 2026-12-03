<template>
  <view class="page">
    <view class="intro">
      <text class="intro-title">你的空间</text>
      <text class="intro-caption">事项按空间分开保存，切换不会分享或移动数据。</text>
    </view>

    <wd-cell-group title="个人空间" value="默认创建" insert border custom-style="margin: 0;">
      <wd-cell title="我的个人空间" label="个人事项、分类和完成记录" clickable>
        <template #suffix>
          <wd-tag type="primary" variant="light" size="small" round>当前</wd-tag>
        </template>
      </wd-cell>
      <view class="privacy-row">
        <wd-tag type="success" variant="light" size="small" round>仅自己可见</wd-tag>
        <text class="privacy-copy">加入共享空间，不会公开这里的内容。</text>
      </view>
    </wd-cell-group>

    <wd-cell-group title="共享空间" value="0 个" insert border custom-style="margin: 28rpx 0 0;">
      <wd-empty icon="user-group" icon-size="44" tip="还没有共享空间">
        <template #bottom>
          <text class="empty-caption">创建空间与家人共同维护，或通过邀请码加入</text>
          <view class="empty-actions">
            <wd-button
              type="primary"
              size="large"
              custom-style="flex: 1;"
              @click="showComingSoon('创建共享空间')"
            >
              创建共享空间
            </wd-button>
            <wd-button
              variant="plain"
              size="large"
              custom-style="flex: 1;"
              @click="showComingSoon('加入共享空间')"
            >
              输入邀请码
            </wd-button>
          </view>
        </template>
      </wd-empty>
    </wd-cell-group>

    <view class="privacy-footnote">
      <text>个人空间始终属于你。共享空间只包含该空间成员共同维护的事项。</text>
    </view>
    <wd-toast selector="spaces" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'

import { useAuthGuard } from '@/composables/use-auth-guard'

useAuthGuard()
const toast = useToast('spaces')

function showComingSoon(action: string) {
  toast.info(`${action}功能即将开放`)
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 18rpx 30rpx calc(140rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}
.intro {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 10rpx 4rpx 28rpx;
  text-align: center;
}
.intro-title {
  color: $tempo-ink;
  font-size: 31rpx;
  font-weight: 650;
}
.intro-caption {
  margin-top: 7rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.55;
}
.privacy-row {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx 24rpx;
  border-top: 1px solid $tempo-line;
}
.privacy-copy {
  margin-left: 13rpx;
  color: $tempo-ink2;
  font-size: 21rpx;
}
.empty-caption {
  display: block;
  margin: 10rpx 24rpx 0;
  color: $tempo-ink3;
  font-size: 21rpx;
  line-height: 1.5;
  text-align: center;
}
.empty-actions {
  display: flex;
  gap: 14rpx;
  margin: 25rpx 24rpx 24rpx;
}
.privacy-footnote {
  margin: 22rpx 18rpx 0;
  color: $tempo-ink3;
  font-size: 20rpx;
  line-height: 1.55;
  text-align: center;
}
</style>
