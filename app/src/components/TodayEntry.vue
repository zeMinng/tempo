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
        <text v-if="meta" class="row-sub">{{ meta }}</text>
      </view>

      <text v-if="value" :class="['row-value', tone ? `is-${tone}` : '']">{{ value }}</text>

      <view v-if="action" class="row-action" @click.stop="emit('action')">
        <wd-button size="small" variant="plain" type="info">{{ action }}</wd-button>
      </view>
    </view>
  </wd-cell>
</template>

<script setup lang="ts">
/**
 * 首页的一条记录，直接用「我的」页那套 wd-cell（size=large）：
 * 32rpx 内边距、32rpx 标题、内缩 24rpx 的半分隔线、行尾箭头都是组件自带的。
 * 主行只放名称，第二行放「类型 · 日期」这类元数据，状态值单独靠右。
 */
const {
  title,
  meta = '',
  value = '',
  tone = undefined,
  action = '',
  link = false,
  border = false,
  readonly = false,
} = defineProps<{
  title: string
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

function onOpen() {
  if (!readonly) {
    emit('open')
  }
}
</script>

<style lang="scss" scoped>
.row {
  display: flex;
  gap: 20rpx;
  align-items: center;
  width: 100%;
  min-width: 0;
  /* wd-cell 的值区默认右对齐，这一行内部自己从左边排 */
  text-align: left;
}

/* 倒数块跟标题首行对齐，不跟着两行内容居中，否则会浮在中间 */
.row-lead {
  display: flex;
  flex-shrink: 0;
  align-self: flex-start;
  align-items: baseline;
}

.row-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}
.row-title {
  overflow: hidden;
  color: $tempo-ink;
  font-size: 32rpx;
  font-weight: 500;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.row-sub {
  overflow: hidden;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 状态是这一行真正要看的东西：与标题同级、加粗、固定列宽右对齐，竖着扫也能对上 */
.row-value {
  flex-shrink: 0;
  width: 176rpx;
  overflow: hidden;
  color: $tempo-ink;
  font-size: 32rpx;
  font-weight: 600;
  line-height: 1.35;
  text-align: right;
  text-overflow: ellipsis;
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