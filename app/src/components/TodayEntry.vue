<template>
  <wd-cell
    size="large"
    :border="border"
    :clickable="!readonly"
    :is-link="link"
    @click="onOpen"
  >
    <view class="row">
      <view v-if="$slots.leading" class="row-lead">
        <slot name="leading" />
      </view>

      <view class="row-main">
        <text class="row-title">{{ title }}</text>
        <text v-if="subtitle" class="row-sub">{{ subtitle }}</text>
      </view>

      <text v-if="value" :class="['row-value', tone ? `is-${tone}` : '']">{{ value }}</text>

      <view v-if="action" class="row-action" @click.stop="emit('action')">
        <wd-button size="small" type="primary">{{ action }}</wd-button>
      </view>
    </view>
  </wd-cell>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * 首页的一条记录，直接用「我的」页那套 wd-cell（size=large）：
 * 32rpx 内边距、32rpx 标题、内缩 24rpx 的半分隔线、行尾箭头都是组件自带的。
 * 内容整块塞进默认插槽，好让名称、类别、状态值、按钮排在一行里不被 50/50 分栏切碎。
 */
const {
  title,
  category = '',
  meta = '',
  value = '',
  tone = undefined,
  action = '',
  link = false,
  border = false,
  readonly = false,
} = defineProps<{
  title: string
  category?: string
  meta?: string
  value?: string
  tone?: 'overdue' | 'soon'
  action?: string
  link?: boolean
  border?: boolean
  readonly?: boolean
}>()

const emit = defineEmits<{
  open: []
  action: []
}>()

const subtitle = computed(() => [category, meta].filter(Boolean).join(' · '))

function onOpen() {
  if (!readonly) {
    emit('open')
  }
}
</script>

<style lang="scss" scoped>
.row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  width: 100%;
  min-width: 0;
  /* wd-cell 的值区默认右对齐，这一行内部自己从左边排 */
  text-align: left;
}

.row-lead {
  display: flex;
  flex-shrink: 0;
  align-items: baseline;
}

.row-main {
  display: flex;
  flex: 1;
  gap: 12rpx;
  align-items: baseline;
  min-width: 0;
}
.row-title {
  flex-shrink: 1;
  min-width: 0;
  overflow: hidden;
  color: $tempo-ink;
  font-size: 32rpx;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.row-sub {
  flex-shrink: 2;
  min-width: 0;
  overflow: hidden;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-value {
  flex-shrink: 0;
  color: $tempo-ink2;
  font-size: 30rpx;
  line-height: 1.5;
  white-space: nowrap;
}
.row-value.is-overdue {
  color: $tempo-red;
}
.row-value.is-soon {
  color: $tempo-amber;
}

.row-action {
  flex-shrink: 0;
}
</style>