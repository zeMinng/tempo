<template>
  <view class="page">
    <!-- 顶部：搜索 + 类型 tabs 收进一条顶到边的白 head（同 packageMine/pages/profile/closet），
         白面只剩这条 head 和下面的卡片，不再几种宽度打架 -->
    <view class="head">
      <wd-search
        v-model="keyword"
        custom-class="head-search"
        hide-cancel
        placeholder-left
        placeholder="搜索名称或备注"
      />
      <!-- 4 个 tab 平分一行，不滑不省略；数量走组件的徽标，不占标题宽度 -->
      <wd-tabs v-model="activeType" custom-class="head-tabs">
        <wd-tab
          v-for="tab in tabs"
          :key="tab.key"
          :name="tab.key"
          :title="tab.label"
          :badge-props="{ value: tab.count, type: 'info' }"
        />
      </wd-tabs>
    </view>

    <!-- 首次加载：库的骨架屏占位，别让「还没有事项」在请求没回来时闪一下 -->
    <wd-skeleton
      :loading="firstLoading"
      animation="gradient"
      :row-col="[1, 1, 1, 1, 1, 1]"
      custom-class="sk"
    />

    <template v-if="!firstLoading">
      <!-- 一段一张卡，靠卡片分块，不加分组小标题；行本身用 ItemRow -->
      <ItemRow
        v-for="section in sections"
        :key="section.key"
        class="group"
        :items="section.rows"
        @select="open"
      />

      <view v-if="!sections.length" class="empty">
        <wd-empty :tip="emptyText">
          <template #bottom>
            <wd-button v-if="keyword" size="small" variant="plain" @click="clearKeyword"
              >清空搜索</wd-button
            >
          </template>
        </wd-empty>
      </view>
    </template>

    <!-- 清单是 tabBar 页，底部常驻栏会和 tabBar 摞成两层，新建用浮动按钮 -->
    <wd-fab :expandable="false" :gap="{ right: 20, bottom: 20 }">
      <template #trigger>
        <view class="fab" @click="openCreate">
          <text class="fab-icon">＋</text>
        </view>
      </template>
    </wd-fab>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { getSupplies } from '@/api/supply'
import { getTasks } from '@/api/task'
import ItemRow, { type ItemRowItem } from '@/components/ItemRow.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useTodayStore } from '@/store/modules/today'
import { buildBuckets, type HomeEntry, type HomeTab } from '@/utils/home-entry'

useAuthGuard()
const today = useTodayStore()
const keyword = ref('')
/** 分段器的 value 是 string，这里不做字面量收窄，比较时再对齐 */
const activeType = ref('all')
const loading = ref(true)

/** 三段的先后按「离要动手还有多久」排：最急的在上，进行中垫底 */
const ORDER: { key: HomeTab; label: string }[] = [
  { key: 'action', label: '要处理' },
  { key: 'upcoming', label: '即将到期' },
  { key: 'progress', label: '进行中' },
]

/** 三段互斥且覆盖全部任务与物件，拼起来就是全集，不会有同一项出现两行 */
const buckets = computed(() => buildBuckets(today.tasks, today.supplies))

const all = computed(() =>
  ORDER.flatMap((section) => buckets.value[section.key].map((row) => ({ row, tab: section.key }))),
)

const tabs = computed(() => [
  { key: 'all' as 'all' | HomeTab, label: '全部', count: all.value.length },
  ...ORDER.map((section) => ({
    key: section.key as 'all' | HomeTab,
    label: section.label,
    count: buckets.value[section.key].length,
  })),
])

/** 至少成功拉过一次才收起骨架屏，刷新时不闪 */
const firstLoading = computed(
  () => loading.value && today.tasks.length === 0 && today.supplies.length === 0,
)

const matched = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  if (!query) {
    return all.value
  }
  return all.value.filter(({ row }) =>
    [row.title, row.category, row.task?.note, row.supply?.note].some((value) =>
      value?.toLowerCase().includes(query),
    ),
  )
})

interface Row extends ItemRowItem {
  entry: HomeEntry
}

/**
 * 左列口径：每种类型只回答一个数字，词固定，不在这里做文案创作。
 * 频次给本轮额度，累计给已记录，消耗品没有在用的那件时给库存。
 */
function leadOf(row: HomeEntry): { cap: string; lead: string } {
  const left = row.daysLeft ?? 0

  if (row.typeKey === 'frequency') {
    const quota = row.task?.quota
    return {
      lead: quota ? `${quota.done}/${quota.target}` : '—',
      cap: quota?.period ?? '本轮',
    }
  }
  if (row.typeKey === 'total') {
    const progress = row.task?.progress
    return {
      lead: progress ? `${progress.value}` : '0',
      cap: progress ? `/ ${progress.target} ${progress.unit}` : '未开始',
    }
  }
  if (row.typeKey === 'consume') {
    if (!row.supply?.active) {
      return { lead: `${row.supply?.stock ?? 0}`, cap: '件库存' }
    }
    return { lead: `${Math.abs(left)}`, cap: left < 0 ? '天前该补' : '天可用' }
  }
  if (row.stateText === '已暂停') {
    return { lead: '—', cap: '已暂停' }
  }
  if (left === 0) {
    return { lead: '今天', cap: row.typeKey === 'once' ? '截止' : '到期' }
  }
  const capText =
    left < 0
      ? row.typeKey === 'replace'
        ? '天前该换'
        : '天前到期'
      : row.typeKey === 'replace'
        ? '天后更换'
        : row.typeKey === 'once'
          ? '天后截止'
          : row.typeKey === 'remind'
            ? '天后提醒'
            : '天后到期'
  return { lead: `${Math.abs(left)}`, cap: capText }
}

function toRow(entry: HomeEntry): Row {
  const parts = [entry.typeLabel, entry.category]
  /* 位置只有物件有值，任务的「未标注」不往行里塞 */
  if (entry.kind === 'supply' && entry.place && entry.place !== '未标注') {
    parts.push(entry.place)
  }
  const { lead, cap } = leadOf(entry)
  return {
    alert: entry.tone === 'overdue',
    entry,
    key: entry.id,
    lead: { cap, value: lead },
    meta: parts.filter(Boolean).join(' · '),
    title: entry.title,
  }
}

/** 全部页按段分卡；单段页必须按段过滤，否则点哪个分段都是同一串 */
const sections = computed(() => {
  if (activeType.value === 'all') {
    return ORDER.map((section) => ({
      key: section.key,
      rows: matched.value
        .filter((entry) => entry.tab === section.key)
        .map((entry) => toRow(entry.row)),
    })).filter((section) => section.rows.length > 0)
  }
  return [
    {
      key: activeType.value,
      rows: matched.value
        .filter((entry) => entry.tab === activeType.value)
        .map((entry) => toRow(entry.row)),
    },
  ].filter((section) => section.rows.length > 0)
})

const emptyText = computed(() => {
  if (keyword.value.trim()) {
    return `没有匹配「${keyword.value.trim()}」的事项或物件`
  }
  return activeType.value === 'all' ? '还没有事项或物件，点右下角新建' : '这一段还没有项目'
})

function open(row: ItemRowItem) {
  const entry = (row as Row).entry
  const url = entry.supply
    ? `/packageRecord/pages/supply/detail?id=${entry.supply.id}`
    : `/packageRecord/pages/task/detail?id=${entry.task?.id}`
  uni.navigateTo({ url })
}

function clearKeyword() {
  keyword.value = ''
}

function openCreate() {
  uni.navigateTo({ url: '/packageRecord/pages/task/entry' })
}

async function loadLists() {
  const [taskRows, supplyRows] = await Promise.all([getTasks(), getSupplies()])
  today.setTasks(taskRows)
  today.setSupplies(supplyRows)
}

onShow(async () => {
  try {
    await loadLists()
  } finally {
    loading.value = false
  }
})
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  padding: 12rpx 32rpx calc(200rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* 顶部一条通栏白 head：搜索（浅灰填充）+ 类型 tabs。写法照抄
 * packageMine/pages/profile/closet/index；负边距顶到屏幕两侧，把页面那条 8rpx 灰边也让给它 */
.head {
  margin: -12rpx -32rpx 0;
  padding: 16rpx 32rpx 0;
  overflow: hidden;
  background: $tempo-panel;

  :deep(.head-search) {
    --wot-search-padding: 0;
    --wot-search-bg: transparent;
    --wot-search-plain-block-bg: #{$tempo-fill};
    --wot-search-input-radius: 8px;
  }

  /* tabs 用默认外观，只收横向内距：默认 20px/项，4 项平分一行会把「即将到期」压成省略号 */
  :deep(.head-tabs) {
    --wot-tabs-nav-bg: transparent;
    --wot-tabs-nav-item-padding: 22rpx 16rpx;
  }
}

/* 骨架屏：白卡上铺几行，形状接近真实行 */
.sk {
  margin-top: 24rpx;
  padding: 32rpx;
  border-radius: 8px;
  background: $tempo-panel;
}

/* 每段一张卡，卡与卡之间留白；卡面与行内文字都在 ItemRow 里 */
.group {
  display: block;
  margin-top: 24rpx;

  /* 行尾那一格只有箭头，按内容收宽，长标题才不会在还有空位时就截断。
     它是 wd-cell 内部节点，只有页面级样式能打进去，只能写在用它的这一页 */
  :deep(.wd-cell__right) {
    flex: none;
  }
}

.empty {
  margin-top: 24rpx;
  padding: 48rpx 0;
  border-radius: 8px;
  background: $tempo-panel;
}

/* 新建：右下角一颗，列表再长也不用滚到底，又不和 tabBar 抢同一条边 */
.fab {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 104rpx;
  height: 104rpx;
  border-radius: 50%;
  background: $tempo-ink;
  box-shadow: 0 8rpx 24rpx rgb(0 0 0 / 16%);

  &-icon {
    color: $tempo-panel;
    font-size: 44rpx;
    line-height: 1;
  }
}
</style>
