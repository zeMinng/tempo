<template>
  <view class="page">
    <text class="section">物件</text>
    <ListCell :items="THING_ITEMS" />

    <text class="section">事项</text>
    <ListCell :items="ITEM_ITEMS" />

    <text class="foot">选完之后，只问你用得上的字段</text>
  </view>
</template>

<script setup lang="ts">
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'

/** 物件三形态：只存参数、按天数换新、按余量补货 */
const THING_ITEMS: ListCellItem[] = [
  {
    value: '只存参数',
    key: 'archive',
    title: '档案',
    to: '/packageRecord/pages/item/create?kind=thing&form=archive',
  },
  {
    value: '到天数换新',
    key: 'replace',
    title: '更换',
    to: '/packageRecord/pages/item/create?kind=thing&form=replace',
  },
  {
    value: '用完提示补货',
    key: 'consume',
    title: '消耗',
    to: '/packageRecord/pages/item/create?kind=thing&form=consume',
  },
]

/** 事项五类：一句话说清它按什么算进度 */
const ITEM_ITEMS: ListCellItem[] = [
  {
    value: '隔几天做一次',
    key: 'cycle',
    title: '周期',
    to: '/packageRecord/pages/item/create?kind=item&type=cycle',
  },
  {
    value: '一周期做够几次',
    key: 'frequency',
    title: '频次',
    to: '/packageRecord/pages/item/create?kind=item&type=frequency',
  },
  {
    value: '攒到目标值',
    key: 'total',
    title: '累计',
    to: '/packageRecord/pages/item/create?kind=item&type=total',
  },
  {
    value: '到日子提醒一次',
    key: 'remind',
    title: '提醒',
    to: '/packageRecord/pages/item/create?kind=item&type=remind',
  },
  {
    value: '有截止日期',
    key: 'once',
    title: '单次',
    to: '/packageRecord/pages/item/create?kind=item&type=once',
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
  padding: 16rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.section {
  display: block;
  margin: 32rpx 8rpx 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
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
