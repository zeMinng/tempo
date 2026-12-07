<template>
  <view class="page">
    <view class="status">
      <text class="sub">{{ headNote }}</text>
      <text class="sub">· 本周 {{ weekDone }}</text>
      <text v-if="refillCount" class="sub is-alert">· {{ refillCount }} 件该补</text>
    </view>

    <wd-notice-bar
      v-if="urgentNotice"
      :text="urgentNotice"
      :type="overdueCount ? 'danger' : 'warning'"
      prefix="warning"
      :scrollable="false"
      custom-style="margin-top: 16rpx; border-radius: 8px;"
    />

    <!-- 第一层：卡片背后是一件真实的物，点开就能处理 -->
    <SectionHead :alert="overdueCount > 0" :note="`${actionThings.length} 件`" title="今天该动" />
    <view v-if="actionThings.length" class="grid grid-two">
      <view v-for="thing in actionThings" :key="thing.id" class="cell cell-two">
        <ThingCard :remaining="today.remainingOf(thing)" :thing="thing" @open="openThing" />
      </view>
    </view>
    <view v-else class="panel empty-panel">
      <wd-empty :icon-size="52" tip="今天没有要动的东西" />
    </view>

    <!-- 第二层：常驻节律，完成也不消失，只是顺延到下一轮 -->
    <SectionHead :note="`${tiles.length} 项`" title="节律" />
    <view class="grid grid-three">
      <view v-for="tile in tiles" :key="`${tile.kind}-${tile.id}`" class="cell cell-three">
        <RhythmTile :tile="tile" @open="openTile" />
      </view>
    </view>

    <!-- 第三层：提醒与单次，做完离场 -->
    <SectionHead :note="`${todoList.length} 项`" title="提醒与单次" />
    <view v-if="todoList.length" class="panel list">
      <TodoRow
        v-for="item in todoList"
        :key="item.id"
        :item="item"
        @finish="finishItem"
        @open="goDetail"
      />
    </view>
    <view v-else class="panel empty-panel">
      <wd-empty :icon-size="52" tip="没有待办的提醒与单次" />
    </view>

    <!-- 第四层：今天已完成，默认只有一行 -->
    <view v-if="doneRows.length" class="done">
      <wd-collapse v-model="doneOpen" :border="false">
        <wd-collapse-item :border="false" :title="`今天已完成 ${doneRows.length} 项`" name="done">
          <view v-for="row in doneRows" :key="row.id" class="done-row">
            <text class="done-time">{{ row.time }}</text>
            <text class="done-title">{{ row.title }}</text>
            <text class="done-meta">{{ row.meta }}</text>
          </view>
        </wd-collapse-item>
      </wd-collapse>
    </view>

    <text class="foot">演示数据 · 记录落在本地，接接口后换成云端</text>

    <!-- 物件面板：一屏内完成一次处理 -->
    <wd-popup v-model="sheetVisible" position="bottom" round safe-area-inset-bottom>
      <view v-if="activeThing" class="sheet">
        <view class="sheet-head">
          <view class="sheet-title-box">
            <text class="sheet-title">{{ activeThing.title }}</text>
            <text class="sheet-sub">{{ sheetSub }}</text>
          </view>
          <wd-tag round size="small" variant="light">
            {{ activeThing.form === 'consume' ? '消耗' : '更换' }}
          </wd-tag>
        </view>

        <wd-cell-group :border="true">
          <wd-cell
            v-for="cell in sheetCells"
            :key="cell.label"
            :label="cell.hint"
            :title="cell.label"
            :value="cell.value"
          />
        </wd-cell-group>

        <view class="sheet-foot">
          <wd-button
            v-if="activeThing.form === 'replace'"
            block
            size="large"
            type="primary"
            @click="doReplace"
          >
            换了
          </wd-button>
          <template v-else>
            <wd-button block size="large" variant="plain" @click="doFinish">用完了</wd-button>
            <wd-button block size="large" type="primary" @click="doRestock">又买了一瓶</wd-button>
          </template>
        </view>
      </view>
    </wd-popup>

    <wd-toast selector="today-home" />
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import RhythmTile from '@/components/today/RhythmTile.vue'
import SectionHead from '@/components/today/SectionHead.vue'
import ThingCard from '@/components/today/ThingCard.vue'
import TodoRow from '@/components/today/TodoRow.vue'
import { useAuthGuard } from '@/composables/use-auth-guard'
import { useTodayStore } from '@/stores/today'
import type { RhythmTileData, TempoItem, TempoThing } from '@/types/item'
import { ringRatio, ringText, typeName } from '@/utils/item-display'

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

useAuthGuard()

const today = useTodayStore()
const toast = useToast('today-home')
const { actionThings, doneList, doneThings, items, refillThings, rhythmThings, todoList } =
  storeToRefs(today)

const todayLabel = computed(() => {
  const now = new Date()
  return `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK_LABELS[now.getDay()]}`
})

/** 原生导航栏标题跟着日期走，每次回到首页重设一次，跨零点也不会停在昨天 */
onShow(() => {
  uni.setNavigationBarTitle({ title: todayLabel.value })
})

const overdueCount = computed(
  () => actionThings.value.filter((row) => today.remainingOf(row) < 0).length,
)

/** 头部副文只讲一件面板说不出来的事：今天该动手的有几件、逾期的有几件 */
const headNote = computed(() => {
  if (!actionThings.value.length) {
    return '今天没有到期的物件，节律照常'
  }
  const overdue = overdueCount.value
  return overdue
    ? `${actionThings.value.length} 件该动，${overdue} 件逾期`
    : `${actionThings.value.length} 件该动`
})

/** Wot UI 提示条只在有明确行动信号时出现，避免首页常驻噪音。 */
const urgentNotice = computed(() => {
  const parts: string[] = []
  if (overdueCount.value) {
    parts.push(`${overdueCount.value} 项已逾期`)
  }
  if (refillCount.value) {
    parts.push(`${refillCount.value} 件物品需要补货`)
  }
  return parts.join(' · ')
})

/* ── 第二层：物件与「频次 / 累计」拼成同一种格子 ────────── */

function itemTile(item: TempoItem): RhythmTileData {
  const { unit, value } = ringText(item)
  return {
    daysLeft: item.daysLeft,
    id: item.id,
    kind: 'item',
    name: item.title,
    ratio: ringRatio(item),
    value: `${value}${unit}`,
  }
}

const tiles = computed<RhythmTileData[]>(() => {
  const thingTiles = rhythmThings.value.map<RhythmTileData>((thing) => {
    const left = today.remainingOf(thing)
    const span = thing.spanDays ?? 0
    return {
      daysLeft: left,
      id: thing.id,
      kind: 'thing',
      name: thing.title,
      ratio: span > 0 ? Math.max(0, Math.min(1, left / span)) : 0,
      value: left > 0 ? `剩 ${left} 天` : `${-left} 天前`,
    }
  })

  const itemTiles = items.value
    .filter((row) => row.type === 'frequency' || row.type === 'total')
    .map((row) => itemTile(row))

  return [...thingTiles, ...itemTiles]
})

/* ── 第四层：物件事件与事项完成合并成一条时间线 ─────────── */

const doneOpen = ref<string[]>([])

const doneRows = computed(() =>
  [
    ...doneThings.value.map((thing) => ({
      id: `t-${thing.id}`,
      meta: '物件',
      time: thing.doneAt ?? '',
      title: thing.title,
    })),
    ...doneList.value.map((item) => ({
      id: `i-${item.id}`,
      meta: typeName(item.type),
      time: item.doneAt ?? '',
      title: item.title,
    })),
  ].toSorted((left, right) => right.time.localeCompare(left.time)),
)

/* ── 物件面板 ─────────────────────────────────── */

const activeThing = ref<TempoThing | null>(null)
const sheetVisible = ref(false)

const sheetSub = computed(() => {
  const thing = activeThing.value
  return [thing?.category, thing?.place].filter(Boolean).join(' · ')
})

const sheetCells = computed(() => {
  const thing = activeThing.value
  if (!thing) {
    return []
  }
  if (thing.form === 'consume') {
    return [
      { hint: '按历史单件天数估', label: '单件可用', value: `${thing.spanDays ?? 0} 天` },
      { hint: '开封一件自动减一', label: '库存', value: `${thing.stock ?? 0} 件` },
      { hint: '上次买到手的时间', label: '上次购买', value: thing.lastAt ?? '未记录' },
      {
        hint: thing.lastPrice && thing.price ? `本次 ¥${thing.price}` : '还没记过第二笔',
        label: '上次价格',
        value: thing.lastPrice ? `¥${thing.lastPrice}` : '未记录',
      },
    ]
  }
  return [
    { hint: '换新后归零重算', label: '更换间隔', value: `每 ${thing.spanDays ?? 0} 天` },
    { hint: '距上次更换', label: '已用', value: `${thing.usedDays ?? 0} 天` },
    { hint: '上次动作', label: '上次更换', value: thing.lastAt ?? '未记录' },
    { hint: '放在哪', label: '位置', value: thing.place ?? '未记录' },
  ]
})

function openThing(thing: TempoThing) {
  activeThing.value = thing
  sheetVisible.value = true
}

function openTile(tile: RhythmTileData) {
  if (tile.kind === 'item') {
    uni.navigateTo({ url: `/pages/item/detail?id=${tile.id}` })
    return
  }
  const thing = today.things.find((row) => row.id === tile.id)
  if (thing) {
    openThing(thing)
  }
}

function doReplace() {
  if (!activeThing.value) {
    return
  }
  today.replaceThing(activeThing.value)
  sheetVisible.value = false
  toast.success('已换新，下一轮从现在开始')
}

function doFinish() {
  if (!activeThing.value) {
    return
  }
  today.finishThing(activeThing.value)
  sheetVisible.value = false
  toast.info('已记为用完，记得补货')
}

function doRestock() {
  if (!activeThing.value) {
    return
  }
  today.restockThing(activeThing.value)
  sheetVisible.value = false
  toast.success('已入库，按新的一瓶重新计时')
}

function finishItem(item: TempoItem) {
  today.finish(item)
  toast.success('已完成')
}

/* ── 头部指标与跳转 ───────────────────────────── */

function toKey(target: Date): string {
  const month = `${target.getMonth() + 1}`.padStart(2, '0')
  const day = `${target.getDate()}`.padStart(2, '0')
  return `${target.getFullYear()}-${month}-${day}`
}

/** 本周一到今天完成的条数，物件事件也算一条 */
const weekDone = computed(() => {
  const now = new Date()
  const offset = (now.getDay() + 6) % 7
  let sum = 0

  for (let index = 0; index <= offset; index += 1) {
    const day = new Date(now)
    day.setDate(now.getDate() - (offset - index))
    sum += today.recordsOf(toKey(day)).filter((row) => row.status === 'done').length
  }

  return sum
})

const refillCount = computed(() => refillThings.value.length)

function goDetail(item: TempoItem) {
  uni.navigateTo({ url: `/pages/item/detail?id=${item.id}` })
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 0 32rpx calc(120rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

/* 原生导航栏显示日期，这里只留一行状态：该动几件、本周完成、几件该补 */
.status {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2rpx 10rpx;
  padding: 22rpx 2rpx 20rpx;
}
.sub {
  color: $tempo-ink3;
  font-size: 23rpx;
  line-height: 1.4;
}
.sub.is-alert {
  color: $tempo-red;
}

/* 小程序不支持 css grid，且父级改不到子组件根节点（样式隔离），
   所以宽度交给页面自己的 .cell 包裹层，子组件内部只负责撑满 */
.grid {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -6rpx;
}
.cell {
  box-sizing: border-box;
  padding: 0 6rpx 12rpx;
}
.cell-two {
  width: 50%;
}
.cell-three {
  width: 33.3333%;
}

.panel {
  border-radius: 8px;
  background: $tempo-panel;
}
.panel.list {
  padding: 0 24rpx;
}
.empty-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 180rpx;
  padding: 20rpx 0;
}

.done {
  margin-top: 28rpx;
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}
.done-row {
  display: flex;
  align-items: baseline;
  gap: 16rpx;
  padding: 14rpx 0;
  border-top: 1rpx solid $tempo-line;
}
.done-time {
  flex-shrink: 0;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
}
.done-title {
  flex: 1;
  overflow: hidden;
  color: $tempo-ink2;
  font-size: 26rpx;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.done-meta {
  flex-shrink: 0;
  color: $tempo-ink3;
  font-size: 21rpx;
  line-height: 1.4;
}

.foot {
  display: block;
  margin-top: 36rpx;
  color: $tempo-ink3;
  font-size: 21rpx;
  line-height: 1.6;
  text-align: center;
}

/* 物件面板 */
.sheet {
  padding: 32rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
}
.sheet-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
  padding-bottom: 22rpx;
}
.sheet-title-box {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}
.sheet-title {
  color: $tempo-ink;
  font-size: 36rpx;
  font-weight: 600;
  line-height: 1.3;
}
.sheet-sub {
  color: $tempo-ink3;
  font-size: 23rpx;
  line-height: 1.3;
}
.sheet-foot {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 30rpx;
}
</style>
