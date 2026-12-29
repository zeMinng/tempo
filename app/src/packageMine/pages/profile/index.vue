<template>
  <view class="page">
    <PanelCard title="身材尺码">
      <template #extra>
        <text class="panel-action" @click="toBody">编辑</text>
      </template>

      <wd-table :data="bodyRows" :border="false" :ellipsis="false">
        <wd-table-column prop="label" label="项目" width="40%" />
        <wd-table-column prop="value" label="数值" width="35%" />
        <wd-table-column prop="unit" label="单位" width="25%" />
      </wd-table>

      <template #foot>身高体重和三围，对着网购尺码表逐项比</template>
    </PanelCard>

    <!-- 衣橱与其他档案各自成页，这一页只留入口和数量 -->
    <view class="entries">
      <ListCell :items="entryItems" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed } from 'vue'

import { getProfileMeasures } from '@/api/profile'
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'
import PanelCard from '@/components/PanelCard.vue'
import { BODY_FIELDS } from '@/packageMine/constants/body-measures'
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
function toBody() {
  uni.navigateTo({ url: '/packageMine/pages/profile/edit' })
}

/** 档案 */
const entryItems = computed<ListCellItem[]>(() => [
  {
    key: 'closet',
    title: '衣橱',
    to: '/packageMine/pages/profile/closet/index',
  },
  {
    key: 'archive',
    title: '其他档案',
    to: '/packageMine/pages/profile/archive/index',
  },
])
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 12rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
}

/* 卡头右侧的可点动作，跟 PanelCard 的 hint 同一档大小 */
.panel-action {
  flex-shrink: 0;
  color: $tempo-blue;
  font-size: 24rpx;
  line-height: 1.4;
}

.entries {
  margin-top: 40rpx;
}
</style>
