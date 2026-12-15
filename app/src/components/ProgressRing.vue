<template>
  <view class="ring" :class="{ 'is-overdue': overdue, 'is-paused': paused }" :style="ringStyle">
    <view class="ring-inner" :style="innerStyle">
      <template v-if="!compact">
        <text class="ring-value" :style="valueStyle">{{ value }}</text>
        <text v-if="unit" class="ring-unit" :style="unitStyle">{{ unit }}</text>
      </template>
    </view>
    <view v-if="tickList.length" class="ticks">
      <view
        v-for="tick in tickList"
        :key="tick.key"
        class="tick"
        :class="{ 'is-filled': tick.filled }"
        :style="tick.style"
      />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{
  /** 本轮剩余天数，负数表示逾期；不传显示占位 */
  daysLeft?: number
  /** 本轮总天数，用于换算环的角度 */
  totalDays?: number
  paused?: boolean
  /** 直径，单位 rpx */
  size?: number
  /** 环外按天打刻度，仅 2–14 天的周期显示 */
  ticks?: boolean
  /** 紧凑模式只保留弧线，不显示中心文字 */
  compact?: boolean
  /** 覆盖环心文字，频次与累计型用来显示配额 */
  label?: string
  /** 覆盖环心单位 */
  unitText?: string
  /** 覆盖弧长比例（0–1），频次与累计型按完成度而非剩余天数 */
  ratio?: number
  /** 覆盖环心数字字号（rpx），列表行里缩小环径时用来保住可读性 */
  valueSize?: number
}>()

const diameter = computed(() => props.size ?? 180)
const stroke = computed(() => Math.max(8, Math.round(diameter.value / 13)))
const innerSize = computed(() => diameter.value - stroke.value * 2)

const overdue = computed(() => (props.daysLeft ?? 0) < 0)

/** 黑弧表示本轮剩余时间，逾期转红，暂停置灰 */
const ringStyle = computed(() => {
  const total = props.totalDays ?? 0
  const left = props.daysLeft ?? 0
  const ratio = props.ratio ?? (total > 0 ? Math.max(0, Math.min(left, total)) / total : 0)
  return {
    '--ring-color': overdue.value ? '#e5483b' : '#171717',
    '--ring-deg': `${Math.round(Math.max(0, Math.min(1, ratio)) * 360)}deg`,
    height: `${diameter.value}rpx`,
    width: `${diameter.value}rpx`,
  }
})

const innerStyle = computed(() => ({
  height: `${innerSize.value}rpx`,
  width: `${innerSize.value}rpx`,
}))

const valueStyle = computed(() => ({
  fontSize: `${props.valueSize ?? Math.min(64, Math.round(diameter.value * 0.27))}rpx`,
}))
const unitStyle = computed(() => ({ fontSize: `${Math.round(diameter.value * 0.12)}rpx` }))

const value = computed(() => {
  if (props.label !== undefined) {
    return props.label
  }
  if (props.paused) {
    return '暂停'
  }
  const left = props.daysLeft
  if (left === undefined) {
    return '—'
  }
  if (left === 0) {
    return '今天'
  }
  return `${Math.abs(left)}`
})

const unit = computed(() => {
  if (props.unitText !== undefined) {
    return props.unitText
  }
  if (props.paused || props.daysLeft === 0) {
    return ''
  }
  return (props.daysLeft ?? 0) > 0 ? '天后' : '天前'
})

/** 一天一个点绕中心均分；实心点数量与本轮剩余天数一致，与黑弧的语义对齐 */
const tickList = computed(() => {
  if (!props.ticks) {
    return []
  }
  const total = props.totalDays ?? 0
  if (total < 2 || total > 14) {
    return []
  }
  const left = Math.max(0, Math.min(props.daysLeft ?? 0, total))
  const filledCount = Math.round(left)
  const radius = diameter.value / 2 + 14
  const ticks: { filled: boolean; key: number; style: { transform: string } }[] = []
  for (let index = 0; index < total; index += 1) {
    ticks.push({
      filled: index < filledCount,
      key: index,
      style: {
        transform: `rotate(${(360 / total) * index}deg) translateY(-${radius}rpx)`,
      },
    })
  }
  return ticks
})
</script>

<style lang="scss" scoped>
.ring {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  /* 不支持 conic-gradient 的机型退化为纯灰环 */
  background: $tempo-line;
  background: conic-gradient(
    var(--ring-color, #171717) 0 var(--ring-deg, 0deg),
    $tempo-line var(--ring-deg, 0deg) 360deg
  );
}
.ring.is-paused {
  background: $tempo-line2;
}
.ring-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: $tempo-panel;
}
.ring-value {
  color: $tempo-ink;
  font-weight: 600;
  line-height: 1;
}
.ring-unit {
  margin-top: 6rpx;
  margin-left: 4rpx;
  color: $tempo-ink3;
  line-height: 1;
}
.is-overdue .ring-value {
  color: $tempo-red;
}

.ticks {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
}
.tick {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 8rpx;
  height: 8rpx;
  margin: -4rpx 0 0 -4rpx;
  border-radius: 50%;
  background: $tempo-line2;
}
.tick.is-filled {
  background: $tempo-ink;
}
</style>
