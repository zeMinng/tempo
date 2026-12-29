<template>
  <view class="panelCard" :class="{ 'is-flush': flush }">
    <wd-card custom-class="panel">
      <template #title>
        <view class="panel-head">
          <text class="panel-title">{{ title }}</text>
          <slot name="extra">
            <text v-if="hint" class="panel-hint">{{ hint }}</text>
          </slot>
        </view>
      </template>

      <slot />

      <view v-if="$slots.foot" class="panel-foot">
        <slot name="foot" />
      </view>
    </wd-card>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  /** 卡片标题，同时交给 wd-card 的 title 属性，样式与 wd-card 默认标题同源 */
  title: string
  /** 标题右侧的灰字说明；要放可点动作时改用 #extra 插槽 */
  hint?: string
  /** 取消内容区的padding */
  flush?: boolean
}>()
</script>

<style lang="scss" scoped>
.panelCard {
  --wot-card-margin-horizontal: 0;
  --wot-card-margin-bottom: 0;
  --wot-card-title-padding: 0;
  /* 正文内距跟标题同一套，标题与内容的左右边缘才对得上 */
  --wot-card-content-padding: 24rpx 32rpx;
}

.panelCard.is-flush {
  --wot-card-content-padding: 0;
}

.panel-head {
  display: flex;
  gap: 16rpx;
  align-items: baseline;
  width: 100%;
  padding: 24rpx 32rpx;
  border-bottom: 1px solid $tempo-line;

  .panel-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--wot-card-title-color, var(--wot-text-main, var(--wot-coolgrey-10, #1d1f29)));
    font-size: var(
      --wot-card-title-font-size,
      var(--wot-typography-title-size-main, var(--wot-n-18, 18px))
    );
    font-weight: var(--wot-card-title-font-weight, var(--wot-font-weight-medium, 600));
    line-height: var(
      --wot-card-title-line-height,
      var(--wot-typography-body-line-height-size-main, var(--wot-n-20, 20px))
    );
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .panel-hint {
    flex: none;
    max-width: 55%;
    overflow: hidden;
    color: $tempo-ink3;
    font-size: 24rpx;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.panel-foot {
  display: block;
  padding: 16rpx 32rpx 20rpx;
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.5;
}
</style>
