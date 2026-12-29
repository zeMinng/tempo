<template>
  <view class="page">
    <!-- 月历：只回看，日期盘停到今天为止 -->
    <view class="cal">
      <wd-calendar-view
        :key="calKey"
        v-model="selectedTs"
        type="date"
        :min-date="MIN_TS"
        :max-date="MAX_TS"
        :first-day-of-week="1"
        :show-panel-title="false"
        switch-mode="month"
        :formatter="dayFormatter"
      />
    </view>

    <!-- 当天记录：日期做卡头、条数在右；行交给 ListCell，空态与加载态都用库组件 -->
    <PanelCard class="log" flush :title="selectedLabel" :hint="countHint">
      <wd-skeleton
        v-if="showSkeleton"
        loading
        animation="gradient"
        :row-col="[1, 1, 1, 1]"
        custom-class="sk"
      />
      <ListCell v-else-if="rows.length" :items="rows" />
      <view v-else class="empty">
        <wd-empty tip="这天没有记录" />
      </view>
    </PanelCard>

    <text class="footnote">回看的是当天写下的记录，事项后来改名或删除都不会改写它。</text>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import type { CalendarDayItem } from '@wot-ui/ui/components/wd-calendar-view/types'
import { computed, ref, watch } from 'vue'

import { getSupplyLogs } from '@/api/supply'
import { getTaskLogs } from '@/api/task'
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'
import PanelCard from '@/components/PanelCard.vue'
import { useTodayStore } from '@/store/modules/today'
import type { TempoRecord } from '@/types/record'
import dayjs from '@/utils/date'

/** 物件流水的动作词：任务只有完成与跳过，事件类型只出现在物件上 */
const KIND_LABELS: Record<string, string> = {
  purchase: '购买',
  open: '开封',
  replace: '换新',
  finish: '用完',
  discard: '丢弃',
  note: '备注',
}

const todayStore = useTodayStore()

/** 只回看，不让选未来：最晚今天，历史给足十年 */
const MAX_TS = dayjs().startOf('day').valueOf()
const MIN_TS = dayjs('2015-01-01').valueOf()
const TODAY_KEY = dayjs(MAX_TS).format('YYYY-MM-DD')

const selectedTs = ref(MAX_TS)
const selectedDay = computed(() => dayjs(selectedTs.value))
const selected = computed(() => selectedDay.value.format('YYYY-MM-DD'))
/** 从别处带日期进来时选中的是别的月份，得让日历按新值重挂才停对月份 */
const calKey = ref(0)

/** 取过的月份；同一个月里换一天不再重复请求 */
const loadedMonths = ref<string[]>([])
const monthLoading = ref(false)

/** 一次取上一月到下一月：翻月看格底的点不用等，也免得换一天就重新请求 */
async function loadWindow({ force = false } = {}) {
  const month = selectedDay.value.format('YYYY-MM')
  if (!force && loadedMonths.value.includes(month)) return

  const start = selectedDay.value.subtract(1, 'month').startOf('month').format('YYYY-MM-DD')
  const end = selectedDay.value.add(1, 'month').endOf('month').format('YYYY-MM-DD')
  monthLoading.value = true
  try {
    const [taskRows, supplyRows] = await Promise.all([
      getTaskLogs({ start, end }),
      getSupplyLogs({ start, end }),
    ])
    todayStore.setRecords(start, end, [...taskRows, ...supplyRows])
    const covered = [-1, 0, 1].map((offset) =>
      selectedDay.value.add(offset, 'month').format('YYYY-MM'),
    )
    loadedMonths.value = [...new Set([...loadedMonths.value, ...covered])]
  } finally {
    monthLoading.value = false
  }
}

const selectedRecords = computed(() => todayStore.recordsOf(selected.value))

/** 当月第一次取数时先给骨架，别让「这天没有记录」闪一下；已经看过的不再闪 */
const showSkeleton = computed(() => {
  const month = selectedDay.value.format('YYYY-MM')
  return monthLoading.value && !loadedMonths.value.includes(month) && !selectedRecords.value.length
})

const rows = computed<ListCellItem[]>(() =>
  selectedRecords.value.map((record) => ({
    key: record.id,
    title: record.title,
    label: labelOf(record),
    value: record.time,
  })),
)

const countHint = computed(() => (rows.value.length ? `${rows.value.length} 条记录` : ''))

const selectedLabel = computed(() => selectedDay.value.format('M月D日 · ddd'))

/** 行副文：事件 + 类别 + 当次执行字段，一行读完 */
function labelOf(record: TempoRecord): string {
  const parts: string[] = []
  if (record.status === 'skipped') {
    parts.push('跳过')
  } else if (record.kind) {
    parts.push(KIND_LABELS[record.kind] ?? record.kind)
  }
  if (record.category) {
    parts.push(record.category)
  }
  if (record.fields?.length) {
    parts.push(
      record.fields.map((field) => `${field.label} ${field.value}${field.unit ?? ''}`).join(' · '),
    )
  }
  return parts.filter(Boolean).join(' · ')
}

/** 有记录的日子在格底点一个点，今天再额外描一圈；wot 的日期格会把 customClass 透传出来 */
function dayFormatter(day: CalendarDayItem): CalendarDayItem {
  const key = dayjs(day.date).format('YYYY-MM-DD')
  const classes: string[] = []
  if (todayStore.recordDates.has(key)) {
    classes.push('has-record')
  }
  if (key === TODAY_KEY) {
    classes.push('is-today')
  }
  return classes.length ? { ...day, customClass: classes.join(' ') } : day
}

onLoad((query) => {
  const date = typeof query?.date === 'string' ? query.date : ''
  const target = dayjs(date)
  if (!date || !target.isValid()) return
  const stamp = target.startOf('day').valueOf()
  if (stamp < MIN_TS || stamp > MAX_TS || stamp === selectedTs.value) return
  selectedTs.value = stamp
  calKey.value += 1
})

watch(selected, () => {
  void loadWindow()
})

onShow(() => {
  void loadWindow({ force: true })
})
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  padding: 12rpx 32rpx calc(56rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* ── 月历卡 ── */
.cal {
  margin-bottom: 24rpx;
  overflow: hidden;
  border-radius: $tempo-radius-sm;
  background: $tempo-panel;

  /* 面板默认按 60px 一行写死高度，5 行和 6 行的月份会差一行，这里让它跟着内容走 */
  :deep(.wd-month-panel__container) {
    height: auto !important;
  }

  /* 日历外观全落在组件变量上，不在页面里重画格子和字 */
  :deep(.wd-calendar-view) {
    --wot-calendar-view-controls-padding: 20rpx 16rpx 4rpx;
    --wot-calendar-view-panel-title-font-size: 30rpx;
    --wot-calendar-view-panel-title-font-weight: 600;
    --wot-calendar-view-panel-title-color: #{$tempo-ink};
    --wot-calendar-view-control-icon-color: #{$tempo-ink3};
    --wot-calendar-view-weeks-padding: 12rpx 8rpx 0;
    --wot-calendar-view-week-font-size: 22rpx;
    --wot-calendar-view-week-color: #{$tempo-ink3};
    --wot-calendar-view-item-padding: 0 8rpx;
    --wot-calendar-view-item-margin-bottom: 0;
    --wot-calendar-view-day-height: 104rpx;
    --wot-calendar-view-day-font-size: 28rpx;
    --wot-calendar-view-day-font-weight: 500;
    --wot-calendar-view-day-color: #{$tempo-ink};
    --wot-calendar-view-color-active: #{$tempo-ink};
    --wot-calendar-view-color-selected: #{$tempo-panel};
    --wot-calendar-view-color-disabled: #{$tempo-ink3};
    --wot-calendar-view-border-radius-active: 8px;
  }

  /* 日期格竖着排：数字在圆角块里居中，记录点落在块下面，不再压到数字上 */
  :deep(.wd-month__day) {
    display: flex;
    align-items: flex-start;
    justify-content: center;
    line-height: 1;
  }

  :deep(.wd-month__day-container) {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 88rpx;
    border-radius: 8px;
  }

  /* 有记录：格底一个小点，扫月份时能看出哪天写过 */
  :deep(.wd-month__day.has-record)::after {
    position: absolute;
    bottom: 22rpx;
    left: 50%;
    width: 6rpx;
    height: 6rpx;
    border-radius: 50%;
    background: $tempo-ink3;
    content: '';
    transform: translateX(-50%);
  }

  /* 选中那格是深色底，点要反过来 */
  :deep(.wd-month__day.is-selected.has-record)::after {
    background: $tempo-panel;
  }

  /* 今天：没被选中时描一圈，用 inset 阴影免得文字挪位 */
  :deep(.wd-month__day.is-today:not(.is-selected) .wd-month__day-container) {
    border-radius: 8px;
    box-shadow: inset 0 0 0 1rpx $tempo-ink;
  }
}

/* ── 当天记录：卡头在 PanelCard，行内文字与内距在这里压一档 ── */
.log {
  --wot-cell-padding-large: 24rpx 32rpx;

  /* 行尾只有时间，按内容收宽，长标题才不会在还有空位时就截断 */
  :deep(.wd-cell__right) {
    flex: none;
  }

  :deep(.wd-cell__title) {
    font-size: 30rpx;
    font-weight: 500;
  }

  :deep(.wd-cell__label) {
    font-size: 24rpx;
    color: $tempo-ink2;
  }

  :deep(.wd-cell__value) {
    font-size: 26rpx;
    color: $tempo-ink3;
    font-variant-numeric: tabular-nums;
  }
}

/* 骨架屏：卡内无内距，自己给一圈 */
.sk {
  display: block;
  padding: 28rpx 32rpx;
}

/* 空态是卡内元素，图标收到与行同高，别抢镜 */
.empty {
  padding: 8rpx 0 16rpx;

  :deep(.wd-empty) {
    padding: 24rpx 0;
  }

  :deep(.wd-empty__image) {
    width: 72rpx;
    height: 72rpx;
  }

  :deep(.wd-empty__tip) {
    margin-top: 12rpx;
    font-size: 26rpx;
    color: $tempo-ink2;
  }
}

.footnote {
  display: block;
  margin-top: 24rpx;
  padding: 0 8rpx;
  color: $tempo-ink3;
  font-size: 20rpx;
  line-height: 1.6;
  text-align: center;
}
</style>
