<template>
  <view class="page" :class="{ 'is-bar': barVisible }">
    <!-- 加载中：按页面骨架占位，避免「物件不存在」在请求没回来时闪一下 -->
    <view v-if="loading" class="skeleton">
      <view class="sk-ring" />
      <view class="sk-line sk-title" />
      <view class="sk-line sk-state" />
      <view v-for="index in 2" :key="index" class="sk-card">
        <view class="sk-line sk-card-title" />
        <view class="sk-line sk-card-row" />
        <view class="sk-line sk-card-row is-short" />
      </view>
    </view>

    <view v-else-if="!supply" class="empty">
      <text class="empty-text">物件不存在或已被删除</text>
    </view>

    <template v-else>
      <!-- 页首：封面 → 剩余天数（没有在用的就报库存）→ 标题 → 状态 -->
      <view class="hero">
        <view v-if="supply.cover" class="cover">
          <image class="cover-img" :src="supply.cover" mode="aspectFill" @click="previewCover" />
        </view>

        <view v-if="!isArchive" class="ring-wrap">
          <ProgressRing
            v-if="showRing"
            :days-left="left"
            :label="ringLabel"
            :paused="supply.paused"
            :ratio="ringRatio"
            :size="240"
            :ticks="supply.form === 'replace'"
            :total-days="supply.spanDays"
            :unit-text="ringUnit"
          />
          <!-- 消耗品手里没有在用的：环无从画起，直接报库存 -->
          <view v-else class="stock-mark">
            <text class="stock-value">{{ supply.stock ?? 0 }}</text>
            <text class="stock-unit">件库存</text>
          </view>
        </view>

        <text class="title">{{ supply.title }}</text>
        <text v-if="metaLine" class="state" :class="{ 'is-alert': tone === 'overdue' }">{{
          metaLine
        }}</text>
      </view>

      <!-- 更换型物件与周期事项一对一，物件的动作在底栏，事项的节律从这里去看 -->
      <view v-if="linkedTask" class="link-task">
        <ListCell
          :items="[{ key: 'task', title: '对应事项', value: linkedTask.title, link: true }]"
          @select="openItem"
        />
      </view>

      <view class="stack">
        <!-- 更换型：上次更换 → 今天 → 下次更换 -->
        <PanelCard v-if="supply.form === 'replace'" title="使用周期">
          <view class="axis">
            <view
              v-for="(node, index) in nodes"
              :key="node.key"
              class="axis-row"
              :class="node.tone"
            >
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
        </PanelCard>

        <!-- 消耗品：这一件用到哪儿，囤了几件在下面的事实表里 -->
        <PanelCard
          v-if="supply.form === 'consume'"
          title="这一件"
          :hint="supply.active && supply.lastAt ? `开封于 ${fmtDate(supply.lastAt)}` : ''"
        >
          <view class="progress">
            <view class="progress-fill" :style="{ width: `${usedPercent}%` }" />
          </view>
          <text class="body-note">{{ useNote }}</text>
        </PanelCard>

        <!-- 物件信息：形态、位置、规格这些定义两列铺开，和事项详情同一套排法 -->
        <PanelCard v-if="facts.length" title="物件信息" :hint="`${facts.length} 项`">
          <view class="facts">
            <view v-for="row in facts" :key="row.label" class="fact">
              <text class="fact-k">{{ row.label }}</text>
              <text class="fact-v">{{ row.value }}</text>
            </view>
          </view>
        </PanelCard>

        <PanelCard v-if="supply.note" title="备注">
          <text class="note">{{ supply.note }}</text>
        </PanelCard>
      </view>
    </template>

    <view v-if="barVisible" class="bar">
      <view class="bar-inner">
        <view class="bar-actions">
          <view class="bar-main">
            <wd-button type="primary" size="large" block :loading="busy" @click="primaryAction">
              {{ primaryText }}
            </wd-button>
          </view>
          <!-- 「买了新的」与用完/开封是两件事，放同一行，不再各占一整行 -->
          <view v-if="secondaryText" class="bar-second">
            <wd-button variant="plain" type="info" size="large" block @click="doRestock">
              {{ secondaryText }}
            </wd-button>
          </view>
          <view v-if="hasPause" class="bar-more">
            <wd-button variant="plain" type="info" size="large" block @click="moreVisible = true">
              <text class="more-dots">···</text>
            </wd-button>
          </view>
        </view>
      </view>
    </view>

    <wd-action-sheet
      v-model="moreVisible"
      title="更多操作"
      cancel-text="取消"
      :actions="moreActions"
      @select="onMoreSelect"
    />

    <wd-toast selector="supply-detail" />
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { computed, ref } from 'vue'

import type { SupplyAction } from '@/api/supply'
import { getSupply, logSupply, pauseSupply } from '@/api/supply'
import { getTask } from '@/api/task'
import ListCell from '@/components/ListCell.vue'
import PanelCard from '@/components/PanelCard.vue'
import ProgressRing from '@/components/ProgressRing.vue'
import { useTodayStore } from '@/store/modules/today'
import type { TempoSupply } from '@/types/supply'
import dayjs from '@/utils/date'
import { displayCategory, remainingOf } from '@/utils/home-entry'

const toast = useToast('supply-detail')
const today = useTodayStore()
const supply = ref<TempoSupply | null>(null)
/** 请求没回来之前页面是骨架屏，不能直接说「已被删除」 */
const loading = ref(true)

/** 骨架屏收起且拿到数据，才算这页可交互；底栏同理 */
const ready = computed(() => !loading.value && Boolean(supply.value))

onLoad(async (query) => {
  const id = typeof query?.id === 'string' ? query.id : ''
  if (!id) {
    loading.value = false
    return
  }
  try {
    supply.value = today.upsertSupply(await getSupply(id))
    if (supply.value.taskId) today.upsertTask(await getTask(supply.value.taskId))
  } finally {
    loading.value = false
  }
})

const left = computed(() => (supply.value ? remainingOf(supply.value) : 0))

/** 档案型没有时间轴，环与动作条都不适用，只列参数 */
const isArchive = computed(() => supply.value?.form === 'archive')

/** 有没有「剩余天数」可画：更换型总有，消耗品要有一件在用的 */
const showRing = computed(
  () =>
    Boolean(supply.value) && (supply.value?.form === 'replace' || Boolean(supply.value?.active)),
)

/** 环画「还剩多少」；已经到期就画满，红环比空环保留信息 */
const ringRatio = computed(() => {
  const span = supply.value?.spanDays ?? 0
  if (span <= 0) {
    return 0
  }
  if (left.value < 0) {
    return 1
  }
  return Math.min(1, Math.max(0, left.value / span))
})

const ringLabel = computed(() => {
  const current = supply.value
  if (!current) {
    return undefined
  }
  if (left.value < 0) {
    return current.form === 'consume' ? '该补货' : '该换'
  }
  return undefined
})

const ringUnit = computed(() => {
  if (left.value <= 0) {
    return ''
  }
  return supply.value?.form === 'consume' ? '天' : '天后'
})

/** 三形态的用户话术，页面只查表不判断 */
const FORM_TEXT: Record<string, string> = {
  archive: '档案',
  consume: '消耗品',
  replace: '更换物件',
}

/**
 * 标题下只留状态：逾期、手里没有在用的。
 * 「还剩 N 天」环里已经写着，形态与周期由物件信息承担；
 * 暂停时环与底栏都已表达，这里不再复述。
 */
const tone = computed(() => {
  const current = supply.value
  if (!current || current.paused) {
    return 'normal'
  }
  if (current.form === 'consume') {
    return current.active && left.value < 0 ? 'overdue' : 'normal'
  }
  return left.value < 0 ? 'overdue' : 'normal'
})

const metaLine = computed(() => {
  const current = supply.value
  if (!current || current.paused) {
    return ''
  }
  if (current.form === 'consume') {
    if (!current.active) {
      return (current.stock ?? 0) > 0 ? '手里没有在用的' : '已用完'
    }
    return left.value < 0 ? `已超 ${-left.value} 天` : ''
  }
  return left.value < 0 ? `逾期 ${-left.value} 天` : ''
})

const DATE_TEXT = /^\d{4}-\d{1,2}-\d{1,2}/

/** 接口给的 2026-12-05 统一成 12月5日；不是日期就原样返回 */
function fmtDate(text: string) {
  const iso = text.match(DATE_TEXT)?.[0]
  return iso ? dayjs(iso).format('M月D日') : text
}

const todayText = () => dayjs().format('M月D日')

/** 下次更换：有上次更换就按间隔推，没有就从剩余天数倒推 */
const nextDate = computed(() => {
  const current = supply.value
  if (!current) {
    return ''
  }
  const iso = (current.lastAt ?? '').match(DATE_TEXT)?.[0]
  if (iso) {
    return dayjs(iso)
      .add(current.spanDays ?? 0, 'day')
      .format('M月D日')
  }
  return dayjs().add(left.value, 'day').format('M月D日')
})

/** 更换型时间轴：上次更换 → 今天 → 下次更换；下次就是今天时合并成一个点 */
const nodes = computed(() => {
  const current = supply.value
  if (!current) {
    return []
  }

  const rows: { date: string; key: string; label: string; tone: string }[] = []
  const todayLabel = todayText()
  if (current.lastAt) {
    rows.push({ date: fmtDate(current.lastAt), key: 'last', label: '上次更换', tone: 'is-done' })
  }

  const next = nextDate.value
  /* 暂停期间不倒数：不插「今天」节点，只留上次更换和恢复后的到期日 */
  if (current.paused) {
    if (next) {
      rows.push({ date: next, key: 'next', label: '下次更换', tone: '' })
    }
    return rows
  }
  if (next === todayLabel) {
    rows.push({ date: todayLabel, key: 'now', label: '今天更换', tone: 'is-now' })
    return rows
  }
  rows.push({ date: todayLabel, key: 'now', label: '今天', tone: 'is-now' })
  if (next) {
    rows.push({ date: next, key: 'next', label: '下次更换', tone: 'is-next' })
  }
  return rows
})

/** 消耗品这一件用了多少：剩余天数反推，环与进度条同一个数 */
const usedPercent = computed(() => {
  const span = supply.value?.spanDays ?? 0
  if (span <= 0) {
    return 0
  }
  return Math.min(100, Math.max(0, Math.round(((span - left.value) / span) * 100)))
})

const useNote = computed(() => {
  const current = supply.value
  if (!current) {
    return ''
  }
  const span = current.spanDays ?? 0
  if (!current.active) {
    return (current.stock ?? 0) > 0
      ? `没有在用的这一件，还有 ${current.stock} 件库存，开启一件后重新计时`
      : '已经用完，也没有库存了'
  }
  const used = Math.max(0, span - left.value)
  if (left.value < 0) {
    return `已用 ${used} 天，超出单件 ${span} 天，该补货了`
  }
  return `已用 ${used} 天 / 共 ${span} 天 · 约 ${left.value} 天后用完`
})

const facts = computed<{ label: string; value: string }[]>(() => {
  const current = supply.value
  if (!current) {
    return []
  }

  const rows: { label: string; value: string }[] = [
    { label: '形态', value: FORM_TEXT[current.form] ?? '' },
    { label: '类别', value: displayCategory(current.category) },
    { label: '位置', value: current.place || '未标注' },
  ]

  if (current.form === 'replace') {
    rows.push(
      { label: '更换间隔', value: `每 ${current.spanDays ?? 0} 天` },
      { label: '上次更换', value: current.lastAt ? fmtDate(current.lastAt) : '未记录' },
    )
  }

  if (current.form === 'consume') {
    if (current.spec) {
      rows.push({ label: '规格', value: current.spec })
    }
    rows.push(
      { label: '单件可用', value: `${current.spanDays ?? 0} 天` },
      { label: '库存', value: `${current.stock ?? 0} 件` },
      { label: '上次购买', value: current.lastAt ? fmtDate(current.lastAt) : '未记录' },
    )
    if (current.price) {
      rows.push({ label: '上次价格', value: `¥${current.price}` })
    }
    if (current.channel) {
      rows.push({ label: '购买渠道', value: current.channel })
    }
  }

  for (const attr of current.attrs ?? []) {
    rows.push({ label: attr.label || '参数', value: attr.value || '未填' })
  }
  return rows
})

const linkedTask = computed(() => {
  const id = supply.value?.taskId
  return id ? today.findTaskById(id) : null
})

function openItem() {
  if (linkedTask.value) {
    uni.navigateTo({ url: `/packageRecord/pages/task/detail?id=${linkedTask.value.id}` })
  }
}

function previewCover() {
  const cover = supply.value?.cover
  if (!cover) return
  uni.previewImage({ urls: [cover] })
}

const busy = ref(false)
const moreVisible = ref(false)

/** 只有更换型有暂停：消耗品的节奏由库存决定，暂停没有意义 */
const hasPause = computed(() => supply.value?.form === 'replace')

const moreActions = computed(() => {
  const current = supply.value
  if (!current || current.form !== 'replace') {
    return []
  }
  return [{ key: 'pause', name: current.paused ? '恢复' : '暂停' }]
})

function onMoreSelect(event: { item: { key?: string } }) {
  if (event.item.key === 'pause') {
    void togglePause()
  }
}

const barVisible = computed(() => ready.value && !isArchive.value)

/** 消耗品的次按钮：不管在用什么，补货都能记 */
const secondaryText = computed(() => (supply.value?.form === 'consume' ? '买了新的' : ''))

const primaryText = computed(() => {
  const current = supply.value
  if (!current) {
    return ''
  }
  if (current.form === 'consume') {
    if (current.active) {
      return '用完了'
    }
    return (current.stock ?? 0) > 0 ? '开启一件' : '买了新的'
  }
  return current.paused ? '已暂停' : '换新了'
})

function primaryAction() {
  const current = supply.value
  if (!current) {
    return
  }
  if (current.form === 'consume') {
    if (current.active) {
      void doFinish()
      return
    }
    if ((current.stock ?? 0) > 0) {
      void doOpen()
      return
    }
    void doRestock()
    return
  }
  if (current.paused) {
    toast.info('已暂停，先恢复再换新')
    return
  }
  void doReplace()
}

async function act(kind: SupplyAction, message: string, amount?: number) {
  if (!supply.value || busy.value) return
  busy.value = true
  try {
    supply.value = today.upsertSupply(await logSupply({ id: supply.value.id, kind, amount }))
    toast.success(message)
    if (supply.value.taskId) today.upsertTask(await getTask(supply.value.taskId))
  } finally {
    busy.value = false
  }
}

/** 换新是一次完整闭环，回首页看结果；消耗品的用完、开封、补货留在本页连着做 */
async function doReplace() {
  if (!supply.value || busy.value) return
  await act('replace', '已换新，下一轮从现在开始')
  setTimeout(() => uni.navigateBack(), 400)
}
function doFinish() {
  void act('finish', '已记为用完')
}
function doOpen() {
  void act('open', '已开启')
}

async function doRestock() {
  if (!supply.value || busy.value) return
  const price = await new Promise<string | null>((resolve) => {
    uni.showModal({
      title: '记录购买',
      editable: true,
      placeholderText: '购买金额，可留空',
      success: (res) => resolve(res.confirm ? (res.content ?? '') : null),
      fail: () => resolve(null),
    })
  })
  if (price === null) return
  const amount = price.trim() ? Number(price) : undefined
  if (amount !== undefined && (!Number.isFinite(amount) || amount < 0)) {
    toast.error('请输入有效金额')
    return
  }
  await act('purchase', '已记录购买', amount)
}

async function togglePause() {
  if (!supply.value || busy.value) return
  busy.value = true
  try {
    supply.value = today.upsertSupply(
      await pauseSupply({ id: supply.value.id, paused: !supply.value.paused }),
    )
    toast.info(supply.value.paused ? '已暂停' : '已恢复')
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  padding: 12rpx 32rpx 40rpx;
  background: $tempo-bg;

  /* 有底栏时把内容顶起来；骨架屏与空态没有底栏，不留那截空白 */
  &.is-bar {
    padding-bottom: calc(180rpx + env(safe-area-inset-bottom));
  }
}

/* 页首：封面 → 环 → 标题 → 状态 */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;

  /* 封面：有图才占位，点一下全屏看 */
  .cover {
    overflow: hidden;
    width: 100%;
    margin-top: 16rpx;
    border-radius: 8px;

    &-img {
      display: block;
      width: 100%;
      height: 300rpx;
    }
  }

  .ring-wrap {
    padding: 24rpx 0 0;

    /* 消耗品没有在用的那一件：用大字库存占住同一个方框 */
    .stock-mark {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 240rpx;
      height: 240rpx;

      &-value {
        color: $tempo-ink;
        font-size: 88rpx;
        font-variant-numeric: tabular-nums;
        font-feature-settings: 'tnum';
        font-weight: 600;
        line-height: 1;
      }

      &-unit {
        margin-top: 10rpx;
        color: $tempo-ink3;
        font-size: 26rpx;
        line-height: 1.4;
      }
    }
  }

  .title {
    margin-top: 28rpx;
    color: $tempo-ink;
    font-size: 44rpx;
    font-weight: 600;
    line-height: 1.3;
    text-align: center;
  }

  .state {
    margin-top: 16rpx;
    color: $tempo-ink3;
    font-size: 26rpx;
    line-height: 1.4;

    &.is-alert {
      color: $tempo-red;
    }
  }
}

/* 对应事项入口：单行卡片，与下面内容卡同宽 */
.link-task {
  margin-top: 20rpx;
}

/* 卡片标题与正文内距都由 PanelCard 给，这里只管卡片之间的间距 */
.stack {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-top: 24rpx;
}

/* 时间轴：左侧点线，右侧标签压日期 */
.axis {
  display: flex;
  flex-direction: column;

  &-row {
    display: flex;
    align-items: stretch;

    &.is-done .axis-date {
      color: $tempo-ink3;
    }

    &.is-now .axis-dot {
      border-color: $tempo-ink;
      background: $tempo-ink;
    }

    &.is-now .axis-title {
      color: $tempo-ink2;
    }

    &.is-now .axis-date {
      color: $tempo-ink;
      font-weight: 600;
    }

    &.is-next .axis-dot {
      border-color: $tempo-ink;
    }

    &:last-child .axis-body {
      padding-bottom: 0;
    }
  }

  &-col {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    width: 16rpx;
    margin-right: 20rpx;
  }

  &-dot {
    box-sizing: border-box;
    flex: none;
    width: 16rpx;
    height: 16rpx;
    margin-top: 13rpx;
    border: 1px solid $tempo-line2;
    border-radius: 50%;
    background: $tempo-panel;
  }

  &-line {
    flex: 1;
    width: 1rpx;
    background: $tempo-line2;
  }

  &-body {
    display: flex;
    flex: 1;
    align-items: baseline;
    justify-content: space-between;
    min-width: 0;
    padding-bottom: 24rpx;
  }

  &-title {
    flex: none;
    color: $tempo-ink3;
    font-size: 26rpx;
    line-height: 1.6;
  }

  &-date {
    min-width: 0;
    margin-left: 24rpx;
    color: $tempo-ink2;
    font-size: 30rpx;
    font-variant-numeric: tabular-nums;
    font-feature-settings: 'tnum';
    line-height: 1.5;
    text-align: right;
  }
}

/* 消耗品单件进度：细条 + 一句说明 */
.progress {
  overflow: hidden;
  height: 8rpx;
  border-radius: 4rpx;
  background: $tempo-fill2;

  &-fill {
    height: 100%;
    border-radius: 4rpx;
    background: $tempo-ink;
  }
}

.body-note {
  display: block;
  margin-top: 20rpx;
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.5;
}

/* 事实表：两列，标签在上值在下，字段多了也不会把卡片拉太长 */
.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 28rpx 24rpx;

  .fact {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
    width: calc((100% - 24rpx) / 2);

    &-k {
      color: $tempo-ink3;
      font-size: 24rpx;
      line-height: 1.4;
    }

    &-v {
      color: $tempo-ink;
      font-size: 30rpx;
      font-variant-numeric: tabular-nums;
      font-feature-settings: 'tnum';
      line-height: 1.5;
      word-break: break-all;
    }
  }
}

.note {
  display: block;
  color: $tempo-ink2;
  font-size: 28rpx;
  line-height: 1.7;
}

/* 骨架屏：形状贴着真实页首与卡片，加载完不跳版 */
.skeleton {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 40rpx;

  .sk-ring {
    width: 240rpx;
    height: 240rpx;
    border-radius: 50%;
  }

  .sk-line {
    height: 28rpx;
    border-radius: 14rpx;
  }

  .sk-ring,
  .sk-line {
    background: $tempo-fill2;
    animation: sk-pulse 1.4s ease-in-out infinite;
  }

  .sk-title {
    width: 46%;
    height: 40rpx;
    margin-top: 32rpx;
  }

  .sk-state {
    width: 30%;
    margin-top: 16rpx;
  }

  .sk-card {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
    box-sizing: border-box;
    width: 100%;
    margin-top: 24rpx;
    padding: 28rpx 32rpx 32rpx;
    border-radius: 8px;
    background: $tempo-panel;

    &-title {
      width: 28%;
      height: 32rpx;
    }

    &-row {
      width: 100%;

      &.is-short {
        width: 64%;
      }
    }
  }
}

@keyframes sk-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.5;
  }
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240rpx;
  border-radius: 8px;
  background: $tempo-panel;

  &-text {
    color: $tempo-ink3;
    font-size: 26rpx;
    line-height: 1.6;
  }
}

/* 底栏：主操作吃满剩余宽度，次操作与「···」按自身宽度靠右，整栏只有一行高 */
.bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1px solid $tempo-line;
  background: $tempo-panel;

  &-inner {
    max-width: 100%;
    margin: 0 auto;
  }

  &-actions {
    display: flex;
    gap: 16rpx;
  }

  &-main {
    flex: 1;
    min-width: 0;
  }

  &-second {
    flex: 0 0 220rpx;
  }

  &-more {
    flex: 0 0 88rpx;

    .more-dots {
      font-size: 30rpx;
      line-height: 1;
      letter-spacing: 2rpx;
    }
  }
}

/* action-sheet 给 popup 传了内联 background: transparent，安全区那条带子要单独压回来 */
:deep(.wd-action-sheet-wrapper__popup) {
  background: $tempo-panel !important;
}
</style>
