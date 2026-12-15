<template>
  <view class="page">
    <wd-card custom-class="panel">
      <template #title>
        <view class="panel-head">
          <text class="panel-title">身材尺码</text>
          <text class="panel-action" @click="toBody">编辑</text>
        </view>
      </template>

      <wd-table :data="bodyRows" :border="false" :ellipsis="false">
        <wd-table-column prop="label" label="项目" width="40%" />
        <wd-table-column prop="value" label="数值" width="35%" />
        <wd-table-column prop="unit" label="单位" width="25%" />
      </wd-table>

      <view class="panel-foot">身高体重和三围，对着网购尺码表逐项比</view>
    </wd-card>

    <!-- 衣橱与其他档案各自成页，这一页只留入口和数量 -->
    <view class="entries">
      <ListCell :items="entryItems" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed } from 'vue'

import ListCell, { type ListCellItem } from "@/components/ListCell.vue"
import { getProfileMeasures } from '@/api/profile'
import { useMeasurementsStore } from '@/store/modules/user/measurements'
const measurements = useMeasurementsStore()

onShow(() => {
  loadMeasures()
})

// 获取身材尺码数据
async function loadMeasures() {
  measurements.set(await getProfileMeasures())
}

/** 身材尺码 */
const BODY_FIELDS = [
  { key: 'shoulder', label: '肩宽', unit: 'cm' },
  { key: 'chest', label: '胸围', unit: 'cm' },
  { key: 'waist', label: '腰围', unit: 'cm' },
  { key: 'hip', label: '臀围', unit: 'cm' },
  { key: 'thigh', label: '大腿围', unit: 'cm' },
  { key: 'foot', label: '脚长', unit: 'mm' },
  { key: 'height', label: '身高', unit: 'cm' },
  { key: 'weight', label: '体重', unit: 'kg' },
] as const
// 计算身材尺码表格数据
const bodyRows = computed(() =>
  BODY_FIELDS.map((field) => {
    const value = measurements.values[field.key]
    return {
      label: field.label,
      unit: field.unit,
      value: value === null || value === undefined ? '未填' : `${value}`,
    }
  }),
)
// 编辑页
function toBody() { uni.navigateTo({ url: '/packageMine/pages/profile/edit' }) }

/** 档案 */
const entryItems = computed<ListCellItem[]>(() => [
  {
    key: "closet",
    title: "衣橱",
    to: "/packageMine/pages/profile/closet/index",
  },
  {
    key: "archive",
    title: "其他档案",
    to: "/packageMine/pages/profile/archive/index",
  },
])
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 16rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
}

:deep(.panel) {
  margin: 0;

  .wd-card__title {
    border-bottom: 1px solid $tempo-line;
  }
}

.panel-head {
  width: 100%;
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  .panel-title {
    font-weight: 600;
  }

  .panel-action {
    flex-shrink: 0;
    color: $tempo-blue;
  }
}

.panel-foot {
  display: block;
  padding: 16rpx 24rpx 20rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.5;
}

.entries {
  margin-top: 40rpx;
}
</style>
