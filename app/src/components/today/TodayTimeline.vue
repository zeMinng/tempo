<template>
  <!-- 时间轴：左侧日期刻度，右侧挂这一天的卡片，卡上带环表示进度或剩余 -->
  <view class="timeline">
    <view v-for="bucket in buckets" :key="bucket.key" class="bucket">
      <view class="rail">
        <text class="rail-relative">{{ bucket.label }}</text>
        <text class="rail-date">{{ bucket.date }}</text>
      </view>

      <view class="lane">
        <view v-for="item in bucket.items" :key="item.id" class="card" @click="emit('open', item)">
          <view class="body">
            <text class="title">{{ item.title }}</text>
            <text v-if="metaOf(item)" class="meta">{{ metaOf(item) }}</text>
          </view>

          <!-- 提醒没有周期，环对它没意义，直接给提醒时刻 -->
          <text v-if="item.type === 'remind'" class="remind-time">{{ remindTimeOf(item) }}</text>
          <!-- 其余类型：环里只放天数，单位由左侧刻度承担，避免重复 -->
          <ProgressRing
            v-else
            :days-left="item.daysLeft"
            :label="ringOf(item)"
            :paused="item.paused"
            :ratio="ringRatio(item)"
            :size="68"
            unit-text=""
          />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { ringRatio, ringText, shortCycle, typeName } from '@/utils/item-display'

import ProgressRing from '../ProgressRing.vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ items: TempoItem[] }>()

const emit = defineEmits<{
  open: [item: TempoItem]
}>()

/** 只排逾期到未来 7 天，更远的归"全部"；逾期合并成一桶，按天数从久到近排 */
const buckets = computed(() => {
  const grouped = new Map<number, TempoItem[]>()

  for (const item of props.items) {
    const days = item.daysLeft ?? 0
    if (days <= 7 && hasDueDate(item)) {
      const key = days < 0 ? -1 : days
      grouped.set(key, [...(grouped.get(key) ?? []), item])
    }
  }

  return [...grouped.entries()]
    .toSorted(([left], [right]) => left - right)
    .map(([key, rows]) => {
      const sorted = rows.toSorted((left, right) => (left.daysLeft ?? 0) - (right.daysLeft ?? 0))
      return {
        // 日期按剩余天数推算，不用数据里写死的 nextDue，避免跨天后错开
        date: dateLabel(sorted[0]?.daysLeft ?? 0),
        items: sorted,
        key,
        label: relativeLabel(key),
      }
    })
})

/** 频次与累计没有到期日，挂在任何一天都不对，交给"全部"面板 */
function hasDueDate(item: TempoItem): boolean {
  return item.type === 'cycle' || item.type === 'once' || item.type === 'remind'
}

function dateLabel(daysLeft: number): string {
  const target = new Date()
  target.setDate(target.getDate() + daysLeft)
  return `${target.getMonth() + 1}月${target.getDate()}日`
}

function relativeLabel(key: number): string {
  if (key === -1) {
    return '逾期'
  }
  if (key === 0) {
    return '今天'
  }
  if (key === 1) {
    return '明天'
  }
  return `${key} 天后`
}

/** 卡片副文只留一句口径：周期项报周期，提醒项右侧已有时刻，其余报类型 */
function metaOf(item: TempoItem): string {
  if (item.type === 'remind') {
    return ''
  }
  return item.type === 'cycle' ? shortCycle(item) : typeName(item.type)
}

/** 提醒时刻去掉"晚/早"前缀，20:00 本身就能读出来 */
function remindTimeOf(item: TempoItem): string {
  return (item.remind ?? '').replace(/^(?<prefix>早|晚|上午|下午)\s*/, '')
}

/** 环心只给数字；提醒项没有到期天数，用「上次完成」的天数兜底 */
function ringOf(item: TempoItem): string {
  const { value } = ringText(item)
  if (value !== '—') {
    return value
  }
  const matched = (item.stateLabel ?? '').match(/^(?<days>\d+)\s*天(?<suffix>前|后)$/)
  return matched?.groups?.days ?? item.stateLabel ?? '—'
}
</script>

<style lang="scss" scoped>
.timeline {
  position: relative;
  margin-top: 8rpx;
}
/* 贯穿整条的刻度线，节点圆点压在线上 */
.timeline::before {
  position: absolute;
  top: 30rpx;
  bottom: 24rpx;
  left: 112rpx;
  width: 2rpx;
  background: $tempo-line2;
  content: '';
}

.bucket {
  position: relative;
  padding-left: 132rpx;
}
.bucket + .bucket {
  margin-top: 20rpx;
}
.bucket::before {
  position: absolute;
  top: 30rpx;
  left: 108rpx;
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: $tempo-ink3;
  content: '';
}
/* 逾期与今天的节点加深，一眼看出位置 */
.bucket:first-child::before {
  background: $tempo-red;
}
.bucket:first-child + .bucket::before {
  background: $tempo-ink;
}

.rail {
  position: absolute;
  top: 20rpx;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  width: 100rpx;
}
.rail-relative {
  color: $tempo-ink;
  font-size: 26rpx;
  font-weight: 500;
  line-height: 1.3;
}
.rail-date {
  margin-top: 4rpx;
  color: $tempo-ink3;
  font-size: 20rpx;
  line-height: 1.3;
}

.lane {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.card {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 10rpx 20rpx;
  border-radius: 8px;
  background: $tempo-panel;
}
.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.title {
  overflow: hidden;
  color: $tempo-ink;
  font-size: 32rpx;
  font-weight: 500;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.meta {
  overflow: hidden;
  margin-top: 4rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.remind-time {
  flex-shrink: 0;
  color: $tempo-ink2;
  font-size: 28rpx;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: 0.5rpx;
}
</style>
