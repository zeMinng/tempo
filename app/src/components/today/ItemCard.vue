<template>
  <view class="item-card" @click="emit('open', item)">
    <view class="body">
      <text class="title">{{ item.title }}</text>
      <text v-if="metaLine" class="meta">{{ metaLine }}</text>
    </view>

    <!-- 提醒没有周期，环对它没意义，直接给提醒时刻 -->
    <text v-if="item.type === 'remind'" class="remind-time">{{ remindTime }}</text>
    <!-- 其余类型：环里只放最有信息量的那个数，单位交给副文 -->
    <ProgressRing
      v-else
      :days-left="item.daysLeft"
      :label="ringLabel"
      :paused="item.paused"
      :ratio="ringRatio(item)"
      :size="84"
      :unit-text="ringUnit"
    />
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { TempoItem } from '@/types/item'
import { ringRatio, ringText, shortCycle } from '@/utils/item-display'

import ProgressRing from '../ProgressRing.vue'

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{ item: TempoItem }>()

const emit = defineEmits<{
  open: [item: TempoItem]
}>()

/** 类别只取二级，避免「生活 › 家居」这种面包屑占位置 */
const shortCategory = computed(() => {
  const [tail] = (props.item.category ?? '').split('›').toReversed()
  return tail?.trim() ?? ''
})

/** 副文：环里已经有的数字不重复写，只补环给不出来的那部分 */
const metaLine = computed(() => {
  const { item } = props

  switch (item.type) {
    case 'cycle': {
      return [shortCategory.value, shortCycle(item)].filter(Boolean).join(' · ')
    }
    case 'once': {
      return [shortCategory.value, '单次', item.periodEnd ?? ''].filter(Boolean).join(' · ')
    }
    case 'remind': {
      return [shortCategory.value, '提醒'].filter(Boolean).join(' · ')
    }
    case 'frequency': {
      return [shortCategory.value, '频次'].filter(Boolean).join(' · ')
    }
    case 'total': {
      return [shortCategory.value, '累计'].filter(Boolean).join(' · ')
    }
    default: {
      return shortCategory.value
    }
  }
})

const remindTime = computed(() =>
  (props.item.remind ?? '').replace(/(?<prefix>早|晚|上午|下午)\s*/g, ''),
)

/** 周期项的天数由副文说清，环里只留数字；频次与累计必须有分母才读得懂 */
const ringUnit = computed(() => {
  const { type } = props.item
  return type === 'frequency' || type === 'total' ? ringText(props.item).unit : ''
})

/** 环心只给数字；提醒以外没有到期天数的（理论上不会出现）退回状态文案 */
const ringLabel = computed(() => {
  const { value } = ringText(props.item)
  if (value !== '—') {
    return value
  }
  const matched = (props.item.stateLabel ?? '').match(/^(?<days>\d+)\s*天(?<suffix>前|后)$/)
  return matched?.groups?.days ?? props.item.stateLabel ?? '—'
})
</script>

<style lang="scss" scoped>
.item-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 20rpx 24rpx;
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
  margin-top: 6rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.remind-time {
  flex-shrink: 0;
  color: $tempo-ink2;
  font-size: 26rpx;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: 0.5rpx;
  white-space: nowrap;
}
</style>
