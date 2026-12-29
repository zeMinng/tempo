<template>
  <view class="page">
    <text class="section">个人档案</text>
    <ListCell :items="ARCHIVE_ITEMS" />

    <text class="section">物件</text>
    <ListCell :items="THING_ITEMS" />

    <text class="section">事项</text>
    <ListCell :items="ITEM_ITEMS" />

    <text class="foot">选完之后，只问你用得上的字段</text>
  </view>
</template>

<script setup lang="ts">
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'

/**
 * 档案型物件单独成组：它不进首页、也不催提醒，
 * 录完就躺在「我的 › 个人档案」里，做的是尺码、型号这类备查资料。
 */
const ARCHIVE_ITEMS: ListCellItem[] = [
  {
    value: '存尺码型号',
    key: 'archive',
    title: '登记',
    to: '/packageRecord/pages/task/create?kind=supply&form=archive',
  },
]

/** 物件两形态：按天数换新、按余量补货 */
const THING_ITEMS: ListCellItem[] = [
  {
    value: '到期换新',
    key: 'replace',
    title: '更换',
    to: '/packageRecord/pages/task/create?kind=supply&form=replace',
  },
  {
    value: '用完补货',
    key: 'consume',
    title: '消耗',
    to: '/packageRecord/pages/task/create?kind=supply&form=consume',
  },
]

/** 事项五类：一句话说清它按什么算进度 */
const ITEM_ITEMS: ListCellItem[] = [
  {
    value: '隔几天一次',
    key: 'cycle',
    title: '周期',
    to: '/packageRecord/pages/task/create?kind=task&type=cycle',
  },
  {
    value: '一周几次',
    key: 'frequency',
    title: '频次',
    to: '/packageRecord/pages/task/create?kind=task&type=frequency',
  },
  {
    value: '攒到目标',
    key: 'total',
    title: '累计',
    to: '/packageRecord/pages/task/create?kind=task&type=total',
  },
  {
    value: '到期提醒',
    key: 'remind',
    title: '提醒',
    to: '/packageRecord/pages/task/create?kind=task&type=remind',
  },
  {
    value: '按截止日',
    key: 'once',
    title: '单次',
    to: '/packageRecord/pages/task/create?kind=task&type=once',
  },
]
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 12rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.section {
  display: block;
  margin: 32rpx 8rpx 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

.section:first-child {
  margin-top: 0;
}

.foot {
  display: block;
  margin-top: 48rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.6;
  text-align: center;
}
</style>
