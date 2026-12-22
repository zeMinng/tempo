<template>
  <view class="page">
    <view class="card">
      <view class="search">
        <wd-search v-model="keyword" hide-cancel placeholder-left placeholder="搜索名称或备注" />
      </view>
      <wd-tabs
        v-model="activeType"
        color="#171717"
        inactive-color="#858480"
        line-theme="underline"
        :animated="false"
      >
        <wd-tab v-for="tab in tabs" :key="tab.key" :title="tab.label" :name="tab.key" />
      </wd-tabs>
      <wd-cell-group v-if="rows.length" size="large">
        <wd-cell
          v-for="row in rows"
          :key="row.id"
          :title="row.title"
          :label="`${row.typeLabel} · ${row.category}`"
          :value="row.stateText"
          is-link
          ellipsis
          @click="open(row)"
        />
      </wd-cell-group>
      <view v-else class="empty"><text class="empty-text">没有符合条件的任务或物件</text></view>
    </view>
    <view class="submit">
      <wd-button type="primary" size="large" block @click="openCreate">新建</wd-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { getSupplies } from '@/api/supply'
import { getTasks } from '@/api/task'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useTodayStore } from '@/store/modules/today'
import { buildBuckets, type HomeEntry } from '@/utils/home-entry'

useAuthGuard()
const today = useTodayStore()
const keyword = ref('')
const activeType = ref('all')
const tabs = [
  { key: 'all', label: '全部' },
  { key: 'action', label: '要处理' },
  { key: 'progress', label: '进行中' },
  { key: 'upcoming', label: '即将到期' },
]
const rows = computed(() => {
  const buckets = buildBuckets(today.tasks, today.supplies)
  // 三段互斥且覆盖全部任务与物件，直接拼起来即可，不会再出现关联任务重复一行
  const all = [...buckets.action, ...buckets.progress, ...buckets.upcoming]
  const selected =
    activeType.value === 'all' ? all : (buckets[activeType.value as keyof typeof buckets] ?? [])
  const query = keyword.value.trim().toLowerCase()
  return selected.filter(
    (row) =>
      !query ||
      [row.title, row.category, row.task?.note, row.supply?.note].some((value) =>
        value?.toLowerCase().includes(query),
      ),
  )
})
function open(row: HomeEntry) {
  const url = row.supply
    ? `/packageRecord/pages/supply/detail?id=${row.supply.id}`
    : `/packageRecord/pages/task/detail?id=${row.task?.id}`
  uni.navigateTo({ url })
}
function openCreate() {
  uni.navigateTo({ url: '/packageRecord/pages/task/entry' })
}
async function loadLists() {
  const [taskRows, supplyRows] = await Promise.all([getTasks(), getSupplies()])
  today.setTasks(taskRows)
  today.setSupplies(supplyRows)
}
onShow(() => {
  void loadLists()
})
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

.head {
  display: flex;
  align-items: center;
  padding: 4rpx 0 20rpx;
}

.card {
  overflow: hidden;
  margin-top: 8rpx;
  padding: 0 16rpx 16rpx;
  border-radius: 8px;
  background: $tempo-panel;
}

.search {
  padding: 24rpx 0 8rpx;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 360rpx;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}

.submit {
  margin-top: 40rpx;
}
</style>
