<template>
  <view class="page">
    <view class="tabs">
      <wd-tabs v-model="activeTab" color="#171717" inactive-color="#9a9a97">
        <wd-tab
          v-for="tab in TAB_LIST"
          :key="tab.key"
          :badge-props="badges[tab.key]"
          :lazy="false"
          :name="tab.key"
          :title="tab.title"
        />
      </wd-tabs>
    </view>

    <view class="picker">
      <wd-segmented
        ref="segment"
        v-model:value="groupLabel"
        :options="GROUP_LABELS"
        vibrate-short
        @change="onGroupChange"
      />
    </view>

    <scroll-view class="body" scroll-y>
      <view class="body-inner">
        <view class="groups">
          <ListGroup
            v-for="group in groups[activeTab]"
            :key="group.key"
            :rows="group.rows"
            :title="group.label"
            @select="openRow"
          />
        </view>

        <wd-empty v-if="!groups[activeTab].length" :tip="activeEmpty" />
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref } from 'vue'

import ListGroup, { type ListGroupItem } from '@/components/ListGroup.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useTodayStore } from '@/store/modules/today'
import {
  buildBuckets,
  groupEntries,
  type GroupMode,
  type HomeEntry,
  type HomeTab,
  leadOf,
} from '@/utils/home-entry'

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

useAuthGuard()

const today = useTodayStore()
const { items, things } = storeToRefs(today)

const TAB_LIST: { empty: string; key: HomeTab; title: string }[] = [
  { empty: '今天没有要处理的事', key: 'action', title: '要处理' },
  { empty: '还没有正在进行的事', key: 'progress', title: '正在进行' },
  { empty: '未来七天没有到期', key: 'upcoming', title: '即将到期' },
]

const activeTab = ref<HomeTab>('action')

const activeEmpty = computed(() => TAB_LIST.find((tab) => tab.key === activeTab.value)?.empty ?? '')

const todayLabel = computed(() => {
  const now = new Date()
  return `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK_LABELS[now.getDay()]}`
})

/** 原生导航栏标题跟着日期走，每次回到首页重设一次，跨零点也不会停在昨天 */
onShow(() => {
  uni.setNavigationBarTitle({ title: todayLabel.value })
  syncSegment()
  setTimeout(() => syncSegment(), 120)
})

/** 分组四档：紧急也是分档不是平铺，四档输出同一种「组头 + 行」，渲染器只有一个 */
const GROUP_OPTIONS: { key: GroupMode; label: string }[] = [
  { key: 'urgent', label: '紧急' },
  { key: 'type', label: '类型' },
  { key: 'category', label: '类别' },
  { key: 'place', label: '位置' },
]

/** Segmented 只认 value，所以展示标签、反查回 mode */
const GROUP_LABELS = GROUP_OPTIONS.map((option) => option.label)

const GROUP_KEY = 'tempo:home-group'

function labelOfMode(mode: GroupMode): string {
  return GROUP_OPTIONS.find((option) => option.key === mode)?.label ?? GROUP_LABELS[0]
}

function modeOfLabel(label: string): GroupMode {
  return GROUP_OPTIONS.find((option) => option.label === label)?.key ?? 'urgent'
}

function initialGroup(): GroupMode {
  const saved = uni.getStorageSync(GROUP_KEY) as GroupMode | ''
  return GROUP_OPTIONS.some((option) => option.key === saved) ? (saved as GroupMode) : 'urgent'
}

const groupLabel = ref(labelOfMode(initialGroup()))

const groupMode = computed<GroupMode>(() => modeOfLabel(groupLabel.value))

/**
 * 分段器的滑块靠挂载时量一次宽度定位。冷启动那一刻容器可能还是 0 宽，
 * 滑块会缩成一条线（选中项反白后文字跟着看不见），所以每次显示都重新量一次。
 */
const segment = ref<{ updateActiveStyle: (animation?: boolean) => void } | null>(null)

function syncSegment(animation = false) {
  nextTick().then(() => segment.value?.updateActiveStyle(animation))
}

function onGroupChange(option: { value: string | number }) {
  groupLabel.value = String(option.value)
  uni.setStorageSync(GROUP_KEY, groupMode.value)
}

/** 三个分区一次算清，互斥且全覆盖，角标数因此恒等于列表条数 */
const buckets = computed(() => buildBuckets(items.value, things.value))

interface HomeGroup {
  key: string
  label: string
  rows: ListGroupItem[]
}

const groups = computed<Record<HomeTab, HomeGroup[]>>(() => ({
  action: toGroups(buckets.value.action, 'action'),
  progress: toGroups(buckets.value.progress, 'progress'),
  upcoming: toGroups(buckets.value.upcoming, 'upcoming'),
}))

interface TabBadge {
  value: number
  type: 'info' | 'primary' | 'success' | 'warning' | 'danger'
  shape: 'bubble' | 'square'
  hidden?: boolean
  border?: boolean
}

/** 角标口径：有多少显示多少（不折成 9+），0 不显示（showZero 默认关），灰底不抢墨色标题 */
function tabBadge(value: number): TabBadge {
  return { border: true, shape: 'square', type: 'info', value }
}

const badges = computed<Record<HomeTab, TabBadge>>(() => ({
  action: tabBadge(buckets.value.action.length),
  progress: tabBadge(buckets.value.progress.length),
  upcoming: tabBadge(buckets.value.upcoming.length),
}))

/* ── 三段共用一套行数据，差异只在行尾那一句 ───── */

/** 组头交给 wd-cell-group，行交给 ListRow，页面只负责把 HomeEntry 摊成一行 */
function toGroups(entries: HomeEntry[], tab: HomeTab): HomeGroup[] {
  return groupEntries(entries, groupMode.value).map((group) => ({
    key: group.key,
    label: group.label,
    rows: group.rows.map((entry) => rowOf(tab, entry)),
  }))
}

/** 副行统一给「类型 · 类别」，囤货件数并进来 */
function metaOf(entry: HomeEntry): string {
  const parts = [entry.typeLabel, entry.category]
  const stock = entry.thing?.stock ?? 0
  if (stock > 0) {
    parts.push(`囤 ${stock} 件`)
  }
  return parts.join(' · ')
}

/** 要处理看状态、正在进行看进度、即将到期看日期 */
function valueOf(tab: HomeTab, entry: HomeEntry): string {
  if (tab === 'action') {
    return entry.stateText
  }
  if (tab === 'progress') {
    return entry.progressText
  }
  return entry.dateText
}

/** 首页只读：点哪一行都去详情页，状态变更只在详情页发生 */
function detailUrlOf(entry: HomeEntry): string | undefined {
  if (entry.thing) {
    return `/packageRecord/pages/thing/detail?id=${entry.thing.id}`
  }
  if (entry.item) {
    return `/packageRecord/pages/item/detail?id=${entry.item.id}`
  }
  return undefined
}

function rowOf(tab: HomeTab, entry: HomeEntry): ListGroupItem {
  const base: ListGroupItem = {
    key: entry.id,
    meta: metaOf(entry),
    title: entry.title,
    to: detailUrlOf(entry),
    tone: entry.tone,
    value: valueOf(tab, entry),
  }
  if (tab === 'progress') {
    /* 推进比例画成环，中心写百分比；一次性没有「推进了多少」，只画个灰圈占位，不写 0% */
    return entry.item?.type === 'once'
      ? { ...base, ring: { compact: true, ratio: 0 } }
      : { ...base, ring: { ratio: entry.ratio } }
  }
  if (tab === 'upcoming') {
    const lead = leadOf(tab, entry)
    return { ...base, leadUnit: lead.unit, leadValue: lead.value }
  }
  return base
}

/** 行点击统一在这里跳：首页只读，状态变更留在详情页 */
function openRow(row: ListGroupItem) {
  if (row.to) {
    uni.navigateTo({ url: row.to })
  }
}
</script>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  height: 100vh;
  padding: 0 32rpx;

  /* tabs 与分组器都靠布局固定在顶部，裁圆角放在组件内部 */
  .tabs {
    flex-shrink: 0;

    :deep(.wd-tabs) {
      overflow: hidden;
      border-radius: 16rpx;
    }
  }

  .picker {
    flex-shrink: 0;
    margin-top: 20rpx;
  }

  /* 只有这块滚：min-height:0 防止 flex 子项被内容撑破而不出滚动 */
  .body {
    flex: 1;
    min-height: 0;

    &-inner {
      padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
    }
  }

  .picker {
    margin-top: 20rpx;
  }

  .groups {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    margin-top: 20rpx;
  }
}
</style>
