<template>
  <view class="page">
    <view v-if="!item" class="card">
      <view class="empty">
        <text class="empty-text">事项不存在或已被删除</text>
      </view>
    </view>

    <template v-else>
      <view class="hero">
        <view class="hero-top">
          <text class="kicker">{{ kicker }}</text>
          <text class="edit" @click="edit">编辑</text>
        </view>

        <view class="ring-wrap">
          <ProgressRing
            v-if="ringVisible"
            :days-left="item.daysLeft ?? 0"
            :label="ringLabel.value"
            :paused="item.paused"
            :ratio="ringRatio(item)"
            :size="320"
            :ticks="item.type === 'cycle'"
            :unit-text="ringLabel.unit"
          />
          <view v-else-if="item.type === 'once'" class="deadline">
            <text class="deadline-day">{{ dueDate.day }}</text>
            <text class="deadline-month">{{ dueDate.month }}</text>
          </view>
          <view v-else class="remind-mark">
            <text class="remind-value">{{ item.lastDone ?? '未开始' }}</text>
            <text class="remind-unit">上次完成</text>
          </view>
        </view>

        <text class="title">{{ item.title }}</text>
        <text class="state" :class="{ 'is-alert': tone === 'overdue' }">{{ item.stateLabel }}</text>
        <text class="sub">{{ subline }}</text>
      </view>

      <!-- 节律卡：周期与一次性给时间轴，频次给本轮额度，累计给进度条，提醒给上次时间 -->
      <view class="card rhythm-card">
        <view class="card-head">
          <text class="card-label">{{ rhythmTitle }}</text>
          <text class="card-value">{{ rhythmValue }}</text>
        </view>

        <view v-if="item.type === 'frequency'" class="quota">
          <view class="quota-dots">
            <view
              v-for="index in item.quota?.target ?? 0"
              :key="index"
              class="quota-dot"
              :class="{ 'is-filled': index <= (item.quota?.done ?? 0) }"
            />
          </view>
          <text class="quota-note">{{ quotaNote }}</text>
        </view>

        <view v-else-if="item.type === 'total'" class="bar-wrap">
          <view class="progress">
            <view
              class="progress-fill"
              :style="{ width: `${Math.round(ringRatio(item) * 100)}%` }"
            />
          </view>
          <text class="quota-note">{{ totalNote }}</text>
        </view>

        <view v-else-if="item.type === 'remind'" class="plain-rows">
          <view class="plain-row">
            <text class="plain-k">频率</text>
            <text class="plain-v">{{ item.cycleLabel }}</text>
          </view>
        </view>

        <view v-else class="axis">
          <view v-for="(node, index) in nodes" :key="node.key" class="axis-row" :class="node.tone">
            <view class="axis-col">
              <view class="axis-dot" />
              <view v-if="index < nodes.length - 1" class="axis-line" />
            </view>
            <view class="axis-body">
              <text class="axis-title">{{ node.label }}</text>
              <text class="axis-date">{{ node.date }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="grid">
        <view v-for="row in gridItems" :key="row.label" class="cell">
          <text class="k">{{ row.label }}</text>
          <text class="v">{{ row.value }}</text>
        </view>
      </view>

      <!-- 定义级字段：创建时填，属于事项本身 -->
      <view v-if="item.fields?.length" class="card block-card">
        <text class="card-label">事项字段</text>
        <view v-for="field in item.fields" :key="field.label" class="field-row">
          <text class="plain-k">{{ field.label }}</text>
          <text class="plain-v">{{ field.value }}{{ field.unit ? ` ${field.unit}` : '' }}</text>
        </view>
      </view>

      <!-- 执行级字段：每次完成时填，只属于那一次 -->
      <view v-if="item.lastLog" class="card block-card">
        <view class="card-head">
          <text class="card-label">上次记录</text>
          <text class="stamp">{{ item.lastLog.at }}</text>
        </view>
        <view v-for="field in item.lastLog.fields" :key="field.label" class="field-row">
          <text class="plain-k">{{ field.label }}</text>
          <text class="plain-v">{{ field.value }}{{ field.unit ? ` ${field.unit}` : '' }}</text>
        </view>
      </view>

      <view v-if="item.note" class="card block-card">
        <text class="note">{{ item.note }}</text>
      </view>

      <text v-if="item.createdAt" class="footnote">创建于 {{ item.createdAt }}</text>
    </template>

    <view v-if="item" class="bar">
      <view class="bar-inner">
        <wd-button type="primary" size="large" block @click="complete">{{ primaryText }}</wd-button>
        <view v-if="barMode === 'cycle'" class="bar-row">
          <wd-button variant="plain" type="info" size="large" block @click="skip">
            跳过本次
          </wd-button>
          <wd-button variant="plain" type="info" size="large" block @click="pause">暂停</wd-button>
        </view>
        <view v-else-if="barMode === 'count'" class="bar-row">
          <wd-button variant="plain" type="info" size="large" block @click="pause">
            暂停
          </wd-button>
        </view>
      </view>
    </view>
    <wd-toast selector="detail" />
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { computed, ref } from 'vue'

import ProgressRing from '@/components/ProgressRing.vue'
import { useTodayStore } from '@/store/modules/today'
import type { TempoItem } from '@/types/item'
import { ringRatio, ringText, typeName } from '@/utils/item-display'

const toast = useToast('detail')
const today = useTodayStore()
const item = ref<TempoItem | null>(null)

onLoad((query) => {
  const id = typeof query?.id === 'string' ? query.id : ''
  if (id) {
    item.value = today.findById(id)
  }
})

const tone = computed(() => {
  if (item.value?.stateLabel === '已完成') {
    return 'done'
  }
  return (item.value?.daysLeft ?? 0) < 0 ? 'overdue' : 'normal'
})

/** 环只给三种有进度的类型，提醒页首用上次完成时间，一次性用日期块 */
const ringVisible = computed(
  () =>
    item.value?.type === 'cycle' ||
    item.value?.type === 'frequency' ||
    item.value?.type === 'total',
)

const ringLabel = computed(() => (item.value ? ringText(item.value) : { unit: '', value: '—' }))

const kicker = computed(() => {
  const current = item.value
  if (!current) {
    return ''
  }
  return [typeName(current.type), current.category, current.carrier].filter(Boolean).join(' · ')
})

const barMode = computed(() => {
  switch (item.value?.type) {
    case 'cycle': {
      return 'cycle'
    }
    case 'frequency':
    case 'total': {
      return 'count'
    }
    default: {
      return 'simple'
    }
  }
})

const primaryText = computed(() => {
  switch (item.value?.type) {
    case 'cycle': {
      return '完成本次'
    }
    case 'frequency':
    case 'total': {
      return '记一次'
    }
    default: {
      return '完成'
    }
  }
})

const TODAY_LABEL = (() => {
  const now = new Date()
  return `${now.getMonth() + 1}月${now.getDate()}日`
})()

/** 把 2026-12-05 归一到 12月5日，便于和今天比较 */
function cnDate(text: string) {
  const iso = text.match(/(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})/)
  if (iso?.groups) {
    return `${Number(iso.groups.month)}月${Number(iso.groups.day)}日`
  }
  return text
}

/** 节律节点：上次完成 → 今天 → 下次到期；下次就是今天时合并成一个点 */
const nodes = computed(() => {
  const current = item.value
  if (!current) {
    return []
  }

  const rows: { date: string; key: string; label: string; tone: string }[] = []
  if (current.lastDone) {
    rows.push({ date: current.lastDone, key: 'last', label: '上次完成', tone: 'is-done' })
  }

  const nextDate = current.nextDue ? cnDate(current.nextDue) : ''
  if (nextDate && nextDate === TODAY_LABEL) {
    rows.push({ date: TODAY_LABEL, key: 'now', label: '今天到期', tone: 'is-now' })
  } else {
    rows.push({ date: TODAY_LABEL, key: 'now', label: '今天', tone: 'is-now' })
    if (nextDate) {
      rows.push({
        date: nextDate,
        key: 'next',
        label: current.type === 'once' ? '截止当天' : '下次到期',
        tone: 'is-next',
      })
    }
  }

  return rows
})

const rhythmTitle = computed(() => {
  switch (item.value?.type) {
    case 'frequency': {
      return '本轮额度'
    }
    case 'total': {
      return '累计进度'
    }
    case 'remind': {
      return '提醒设置'
    }
    case 'once': {
      return '截止'
    }
    default: {
      return '节律'
    }
  }
})

const rhythmValue = computed(() => {
  const current = item.value
  if (!current) {
    return ''
  }
  switch (current.type) {
    case 'frequency': {
      return `${current.quota?.done ?? 0} / ${current.quota?.target ?? 0} 次`
    }
    case 'total': {
      return `${current.progress?.value ?? 0} / ${current.progress?.target ?? 0} ${current.progress?.unit ?? ''}`
    }
    case 'remind': {
      return current.remind ?? '未设置'
    }
    case 'once': {
      return current.periodEnd ?? '—'
    }
    default: {
      const left = current.daysLeft ?? 0
      if (left < 0) {
        return `逾期 ${Math.abs(left)} 天`
      }
      if (left === 0) {
        return '今天到期'
      }
      const total = current.totalDays ?? 0
      return `已过 ${total - left} / ${total} 天`
    }
  }
})

const quotaNote = computed(() => {
  const quota = item.value?.quota
  if (!quota) {
    return ''
  }
  const remains = Math.max(0, quota.target - quota.done)
  if (remains === 0) {
    return `${quota.period}已达标，下一轮自动开始`
  }
  return `${quota.period}还差 ${remains} 次${quota.resetAt ? ` · ${quota.resetAt} 结算` : ''}`
})

const totalNote = computed(() => {
  const current = item.value
  if (!current?.progress) {
    return ''
  }
  const remains = Math.max(0, current.progress.target - current.progress.value)
  const percent = Math.round(ringRatio(current) * 100)
  return `还差 ${remains} ${current.progress.unit} · 已完成 ${percent}%`
})

const subline = computed(() => {
  const current = item.value
  if (!current) {
    return ''
  }
  const DATE_PREFIX = { cycle: '下次', frequency: '本轮结算', once: '截止' } as const
  const parts: string[] = []
  const prefix = DATE_PREFIX[current.type as keyof typeof DATE_PREFIX]
  if (current.nextDue && prefix) {
    parts.push(`${prefix} ${current.nextDue}`)
  }
  /* 提醒型的提醒时间已由节律卡承载，不在副标题重复 */
  if (current.remind && current.type !== 'remind') {
    parts.push(current.remind)
  }
  return parts.join(' · ')
})

/** 一次性用截止日期大字替代环 */
const dueDate = computed(() => {
  const text = item.value?.periodEnd ?? item.value?.nextDue ?? ''
  const cn = text.match(/(?<month>\d{1,2})月(?<day>\d{1,2})日/)
  if (cn?.groups) {
    return { day: cn.groups.day, month: `${cn.groups.month}月` }
  }
  const iso = text.match(/(?<y>\d{4})-(?<month>\d{2})-(?<day>\d{2})/)
  return {
    day: iso?.groups?.day ?? '--',
    month: iso?.groups?.month ? `${Number(iso.groups.month)}月` : '--',
  }
})

const gridItems = computed(() => {
  const current = item.value
  if (!current) {
    return []
  }
  const rows = [{ label: '类型', value: typeName(current.type) }]

  switch (current.type) {
    case 'frequency': {
      rows.push(
        { label: '周期口径', value: current.quota?.period ?? current.cycleLabel },
        { label: '本轮结算', value: current.quota?.resetAt ?? '—' },
        { label: '上次完成', value: current.lastDone ?? '—' },
        { label: '提醒', value: current.remind ?? '未设置' },
      )
      break
    }
    case 'total': {
      rows.push(
        {
          label: '目标',
          value: `${current.progress?.target ?? 0} ${current.progress?.unit ?? ''}`,
        },
        {
          label: '已完成',
          value: `${current.progress?.value ?? 0} ${current.progress?.unit ?? ''}`,
        },
        { label: '开始于', value: current.createdAt ?? '—' },
      )
      break
    }
    case 'remind': {
      rows.push(
        { label: '上次完成', value: current.lastDone ?? '未开始' },
        { label: '类型', value: '提醒' },
      )
      break
    }
    case 'once': {
      rows.push(
        { label: '截止', value: current.periodEnd ?? '—' },
        { label: '提醒', value: current.remind ?? '未设置' },
        { label: '创建于', value: current.createdAt ?? '—' },
      )
      break
    }
    default: {
      rows.push(
        { label: '周期', value: current.cycle ?? '—' },
        { label: '下次到期', value: current.nextDue ?? '—' },
        { label: '首次执行', value: current.firstDate ?? '—' },
        { label: '上次完成', value: current.lastDone ?? '—' },
        { label: '提醒', value: current.remind ?? '未设置' },
      )
    }
  }

  if (current.category) {
    rows.push({ label: '类别', value: current.category })
  }
  return rows
})

function complete() {
  const current = item.value
  if (!current) {
    return
  }
  today.finish(current)
  toast.success(`已完成「${current.title}」`)
  setTimeout(() => {
    uni.navigateBack()
  }, 500)
}

function skip() {
  const current = item.value
  if (!current) {
    return
  }
  today.skip(current)
  toast.info('已跳过本次，顺延到下一轮')
}

function pause() {
  const current = item.value
  if (!current) {
    return
  }
  today.togglePause(current)
  toast.info(current.paused ? '已暂停' : '已恢复')
}

function edit() {
  toast.info('编辑功能即将开放')
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  margin: 0 auto;
  padding: 8rpx 32rpx calc(360rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx 0 8rpx;
}
.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0 8rpx;
}
.kicker {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.edit {
  color: $tempo-ink;
  font-size: 26rpx;
  line-height: 1.4;
}

.ring-wrap {
  padding: 24rpx;
  margin-top: 24rpx;
}

.deadline {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 320rpx;
  height: 320rpx;
}
.deadline-day {
  color: $tempo-ink;
  font-size: 112rpx;
  font-weight: 600;
  line-height: 1;
}
.deadline-month {
  margin-top: 12rpx;
  color: $tempo-ink3;
  font-size: 28rpx;
  line-height: 1.4;
}

.remind-mark {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 320rpx;
  height: 320rpx;
}
.remind-value {
  color: $tempo-ink;
  font-size: 52rpx;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
}
.remind-unit {
  margin-top: 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

.title {
  margin-top: 24rpx;
  color: $tempo-ink;
  font-size: 44rpx;
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
}
.state {
  margin-top: 8rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.state.is-alert {
  color: $tempo-red;
}
.sub {
  margin-top: 16rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.5;
  text-align: center;
}

.card {
  border-radius: 8px;
  background: $tempo-panel;
}
.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.card-label {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.card-value {
  color: $tempo-ink;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 1.4;
}

.rhythm-card {
  margin-top: 40rpx;
  padding: 28rpx;
}

.axis {
  margin-top: 24rpx;
}
.axis-row {
  display: flex;
  align-items: stretch;
}
.axis-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 20rpx;
  margin-right: 20rpx;
}
.axis-dot {
  box-sizing: border-box;
  flex-shrink: 0;
  width: 16rpx;
  height: 16rpx;
  margin-top: 12rpx;
  border: 2rpx solid $tempo-line2;
  border-radius: 50%;
  background: $tempo-panel;
}
.axis-line {
  flex: 1;
  width: 1rpx;
  min-height: 40rpx;
  background: $tempo-line2;
}
.axis-row.is-done .axis-dot {
  border-color: $tempo-ink3;
  background: $tempo-ink3;
}
.axis-row.is-now .axis-dot {
  width: 20rpx;
  height: 20rpx;
  margin-top: 10rpx;
  border-color: $tempo-ink;
  background: $tempo-ink;
}
.axis-row.is-next .axis-dot {
  border-color: $tempo-ink;
}

.axis-body {
  display: flex;
  flex: 1;
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 24rpx;
}
.axis-row:last-child .axis-body {
  padding-bottom: 0;
}
.axis-title {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}
.axis-row.is-now .axis-title {
  color: $tempo-ink;
  font-weight: 600;
}
.axis-date {
  color: $tempo-ink2;
  font-size: 26rpx;
  line-height: 1.4;
}
.axis-row.is-now .axis-date {
  color: $tempo-ink;
  font-weight: 600;
}

/* 频次：一格一次，实心为已用额度 */
.quota {
  margin-top: 24rpx;
}
.quota-dots {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}
.quota-dot {
  box-sizing: border-box;
  width: 40rpx;
  height: 40rpx;
  border: 2rpx solid $tempo-line2;
  border-radius: 4rpx;
}
.quota-dot.is-filled {
  border-color: $tempo-ink;
  background: $tempo-ink;
}
.quota-note {
  display: block;
  margin-top: 16rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.5;
}

/* 累计：细进度条 */
.bar-wrap {
  margin-top: 24rpx;
}
.progress {
  overflow: hidden;
  height: 8rpx;
  border-radius: 4rpx;
  background: $tempo-fill2;
}
.progress-fill {
  height: 100%;
  border-radius: 4rpx;
  background: $tempo-ink;
}

.plain-rows {
  margin-top: 20rpx;
}
.plain-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 12rpx 0;
}
.plain-k {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.5;
}
.plain-v {
  color: $tempo-ink;
  font-size: 26rpx;
  line-height: 1.5;
}

.grid {
  display: flex;
  flex-wrap: wrap;
  overflow: hidden;
  margin-top: 24rpx;
  border-radius: 8px;
  background: $tempo-panel;
}
.cell {
  box-sizing: border-box;
  width: 50%;
  padding: 26rpx 28rpx;
  border-bottom: 1px solid $tempo-line;
}
.cell:nth-child(odd) {
  border-right: 1px solid $tempo-line;
}
.cell:nth-last-child(-n + 2) {
  border-bottom: none;
}
/* 奇数项时最后一格占满整行，避免右下留白 */
.cell:last-child:nth-child(odd) {
  width: 100%;
  border-right: none;
}
.k {
  display: block;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}
.v {
  display: block;
  margin-top: 8rpx;
  color: $tempo-ink;
  font-size: 28rpx;
  line-height: 1.4;
}

.block-card {
  margin-top: 24rpx;
  padding: 28rpx;
}
.field-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 16rpx;
}
.stamp {
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}

.note {
  color: $tempo-ink2;
  font-size: 26rpx;
  line-height: 1.7;
}

.footnote {
  display: block;
  margin-top: 32rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.6;
  text-align: center;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240rpx;
}
.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}

.bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1px solid $tempo-line;
  background: $tempo-panel;
}
.bar-inner {
  max-width: 100%;
  margin: 0 auto;
}
.bar-row {
  display: flex;
  gap: 16rpx;
  margin-top: 16rpx;
}
</style>
