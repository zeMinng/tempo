<template>
  <view class="page">
    <view v-if="!supply" class="card empty">
      <text class="empty-text">物件不存在或已被删除</text>
    </view>

    <template v-else>
      <view class="hero">
        <view v-if="supply.cover" class="cover">
          <image class="cover-img" :src="supply.cover" mode="aspectFill" @click="previewCover" />
        </view>

        <text class="kicker">{{ kicker }}</text>

        <view v-if="!isArchive" class="ring-wrap">
          <ProgressRing
            :days-left="left"
            :label="left <= 0 ? shortLabel : undefined"
            :paused="supply.paused"
            :ratio="ringRatio"
            :size="280"
            :total-days="supply.spanDays"
            :unit-text="left <= 0 ? '' : supply.form === 'consume' ? '天' : '天后'"
          />
        </view>

        <text class="title">{{ supply.title }}</text>
        <text class="state" :class="{ 'is-alert': left < 0 }">{{ stateText }}</text>
        <text class="sub">{{ subline }}</text>
      </view>

      <view class="panel cells">
        <wd-cell-group>
          <wd-cell
            v-for="(cell, index) in cells"
            :key="cell.label"
            :border="index > 0"
            size="large"
            :title="cell.label"
            :value="cell.value"
          />
        </wd-cell-group>
      </view>

      <!-- 与更换型物件一对一的周期事项，从这里回到事项视角 -->
      <view v-if="linkedTask" class="panel link" @click="openItem">
        <text class="link-label">对应事项</text>
        <text class="link-title">{{ linkedTask.title }}</text>
        <text class="link-arrow">→</text>
      </view>

      <text class="footnote">所有动作都在这一步完成，首页只负责展示</text>
    </template>

    <view v-if="supply && !isArchive" class="bar">
      <view class="bar-inner">
        <template v-if="supply.form === 'consume'">
          <wd-button v-if="supply.active" block size="large" variant="plain" @click="doFinish"
            >用完了</wd-button
          >
          <wd-button
            v-else-if="(supply.stock ?? 0) > 0"
            block
            size="large"
            type="primary"
            @click="doOpen"
            >开启一件</wd-button
          >
          <wd-button
            block
            size="large"
            :type="supply.active ? 'primary' : 'info'"
            @click="doRestock"
            >又买了一瓶</wd-button
          >
        </template>
        <template v-else>
          <wd-button block size="large" type="primary" @click="doReplace">换新了</wd-button>
          <wd-button block size="large" variant="plain" type="info" @click="togglePause">
            {{ supply.paused ? '恢复' : '暂停' }}
          </wd-button>
        </template>
      </view>
    </view>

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
import ProgressRing from '@/components/ProgressRing.vue'
import { useTodayStore } from '@/store/modules/today'
import type { TempoSupply } from '@/types/supply'
import { buildSupplyEntry, displayCategory, remainingOf } from '@/utils/home-entry'

const toast = useToast('supply-detail')
const today = useTodayStore()
const supply = ref<TempoSupply | null>(null)

onLoad(async (query) => {
  const id = typeof query?.id === 'string' ? query.id : ''
  if (id) {
    supply.value = today.upsertSupply(await getSupply(id))
    if (supply.value.taskId) today.upsertTask(await getTask(supply.value.taskId))
  }
})

/** 展示文案与首页同一套口径，不在这里另写一遍 */
const entry = computed(() =>
  supply.value
    ? buildSupplyEntry(supply.value)
    : { category: '', place: '', progressText: '', stateText: '', typeLabel: '' },
)

const left = computed(() => (supply.value ? remainingOf(supply.value) : 0))

/** 档案型没有时间轴，环与动作条都不适用，只列参数 */
const isArchive = computed(() => supply.value?.form === 'archive')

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

const shortLabel = computed(() => (supply.value?.form === 'consume' ? '该补货' : '该换'))

/** 三形态的用户话术，页面只查表不判断 */
const FORM_TEXT: Record<string, string> = {
  archive: '档案',
  consume: '消耗品',
  replace: '更换物件',
}

const kicker = computed(() => {
  const form = supply.value?.form
  const kind = form ? FORM_TEXT[form] : ''
  return [kind, entry.value.category].filter(Boolean).join(' · ')
})

/** 环已经说了还剩多久，这里补一句「用了多久 / 该补货」 */
const stateText = computed(() => {
  const current = supply.value
  if (!current) {
    return ''
  }
  if (current.paused) {
    return '已暂停'
  }
  if (current.form === 'archive') {
    return '只记参数 · 不进首页'
  }
  if (current.form === 'consume') {
    return entry.value.stateText
  }
  return `已用 ${current.usedDays ?? 0} 天 · 每 ${current.spanDays ?? 0} 天`
})

const subline = computed(() => entry.value.place)

const cells = computed<{ label: string; value: string }[]>(() => {
  const current = supply.value
  if (!current) {
    return []
  }

  const rows: { label: string; value: string }[] = [
    { label: '形态', value: FORM_TEXT[current.form] ?? '' },
    { label: '类别', value: displayCategory(current.category) },
    { label: '位置', value: current.place || '未标注' },
  ]

  /* 档案型只答「参数是多少」，一屏到底不折叠 */
  if (current.form === 'archive') {
    for (const attr of current.attrs ?? []) {
      rows.push({ label: attr.label || '参数', value: attr.value || '未填' })
    }
    if (current.note) {
      rows.push({ label: '备注', value: current.note })
    }
    return rows
  }

  if (current.form === 'consume') {
    if (current.spec) {
      rows.push({ label: '规格', value: current.spec })
    }
    rows.push(
      { label: '单件可用', value: `${current.spanDays ?? 0} 天` },
      { label: '库存', value: `${current.stock ?? 0} 件` },
      { label: '上次购买', value: current.lastAt ?? '未记录' },
      { label: '上次价格', value: current.lastPrice ? `¥${current.lastPrice}` : '未记录' },
      { label: '当前单价', value: current.price ? `¥${current.price}` : '未记录' },
    )
    if (current.channel) {
      rows.push({ label: '购买渠道', value: current.channel })
    }
    for (const attr of current.attrs ?? []) {
      rows.push({ label: attr.label || '参数', value: attr.value || '未填' })
    }
    if (current.note) {
      rows.push({ label: '备注', value: current.note })
    }
    return rows
  }

  rows.push(
    { label: '更换间隔', value: `每 ${current.spanDays ?? 0} 天` },
    { label: '已用', value: `${current.usedDays ?? 0} 天` },
    {
      label: '剩余',
      value: left.value < 0 ? `已逾期 ${-left.value} 天` : `${left.value} 天`,
    },
    { label: '上次更换', value: current.lastAt ?? '未记录' },
  )
  for (const attr of current.attrs ?? []) {
    rows.push({ label: attr.label || '参数', value: attr.value || '未填' })
  }
  if (current.note) {
    rows.push({ label: '备注', value: current.note })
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

/** 换新是一次完整闭环，回首页看结果；消耗品的用完与补货留在本页连着做 */
function backToHome() {
  setTimeout(() => {
    uni.navigateBack()
  }, 400)
}

const busy = ref(false)

async function act(kind: SupplyAction, message: string, amount?: number) {
  if (!supply.value || busy.value) return
  busy.value = true
  try {
    supply.value = today.upsertSupply(await logSupply({ id: supply.value.id, kind, amount }))
    toast.success(message)
    if (supply.value.taskId) today.upsertTask(await getTask(supply.value.taskId))
    if (kind === 'replace') backToHome()
  } finally {
    busy.value = false
  }
}

function doReplace() {
  void act('replace', '已换新，下一轮从现在开始')
}
function doFinish() {
  void act('finish', '已记为用完')
}
function doOpen() {
  void act('open', '已开启')
}

async function doRestock() {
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
  margin: 0 auto;
  padding: 8rpx 32rpx calc(300rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx 0 8rpx;
}

.kicker {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

/* 封面：有图才占位，点一下全屏看 */
.cover {
  overflow: hidden;
  width: 100%;
  margin-bottom: 24rpx;
  border-radius: 8px;
}
.cover-img {
  display: block;
  width: 100%;
  height: 360rpx;
}

.ring-wrap {
  padding: 24rpx;
  margin-top: 16rpx;
}

.title {
  margin-top: 16rpx;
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
  margin-top: 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.5;
  text-align: center;
}

.panel {
  overflow: hidden;
  margin-top: 32rpx;
  border-radius: 8px;
  background: $tempo-panel;
}

.cells {
  margin-top: 40rpx;
}

.link {
  display: flex;
  gap: 16rpx;
  align-items: baseline;
  padding: 32rpx;
}

.link-label {
  flex-shrink: 0;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.5;
}

.link-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: $tempo-ink;
  font-size: 30rpx;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.link-arrow {
  flex-shrink: 0;
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.5;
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
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  max-width: 100%;
  margin: 0 auto;
}
</style>
