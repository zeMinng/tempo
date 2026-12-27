<template>
  <view class="list-cell">
    <wd-cell-group insert size="large" custom-style="margin: 0">
      <wd-cell
        v-for="(item, index) in items"
        :key="item.key"
        :title="item.title"
        :label="item.label"
        :value="item.value"
        :ellipsis="item.ellipsis ?? true"
        center
        :is-link="item.link ?? !!item.to"
        :border="index > 0"
        :to="item.to"
        @click="onSelect(item)"
      >
        <template v-if="item.thumb" #prefix>
          <image class="thumb" :src="item.thumb" mode="aspectFill" />
        </template>
      </wd-cell>
    </wd-cell-group>
  </view>
</template>

<script setup lang="ts">
export interface ListCellItem {
  /** 唯一标识，便于父级区分点击行为 */
  key: string
  /** 标题 */
  title: string
  /** 标题下的说明 */
  label?: string
  /** 右侧展示值 */
  value?: string
  /** 是否显示右侧箭头，默认跟随 to */
  link?: boolean
  /** 右侧值单行省略，默认开：窄屏上行尾折两行会把行高撑乱 */
  ellipsis?: boolean
  /** 行首缩略图地址，不传就不渲染，也不留空位 */
  thumb?: string
  /** 点击跳转地址 */
  to?: string
}

defineProps<{ items: ListCellItem[] }>()

const emit = defineEmits<{
  select: [item: ListCellItem]
}>()

function onSelect(item: ListCellItem) {
  emit('select', item)
}
</script>

<style lang="scss" scoped>
.list-cell {
  --wot-cell-group-insert-margin: 0;
}

/* 行首缩略图：方形、与标题同高，右侧留出 20rpx 间距 */
.thumb {
  display: block;
  flex: none;
  width: 88rpx;
  height: 88rpx;
  margin-right: 20rpx;
  border-radius: 8rpx;
  background: $tempo-fill;
}
</style>
