<template>
  <view class="page" :class="{ 'is-bar': ready }">
    <!-- 加载中：按页面骨架占位，避免「事项不存在」在请求没回来时闪一下 -->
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

    <view v-else-if="!task" class="empty">
      <text class="empty-text">事项不存在或已被删除</text>
    </view>

    <template v-else>
      <!-- 页首：封面 → 进度环 → 标题 → 状态 -->
      <view class="hero">
        <view v-if="task.cover" class="cover">
          <image class="cover-img" :src="task.cover" mode="aspectFill" @click="previewCover" />
        </view>

        <view class="ring-wrap">
          <ProgressRing
            v-if="ringVisible"
            :days-left="task.daysLeft ?? 0"
            :label="ringLabel.value"
            :paused="task.paused"
            :ratio="ringRatio(task)"
            :size="240"
            :ticks="task.type === 'cycle'"
            :unit-text="ringLabel.unit"
          />
          <view v-else-if="task.type === 'once'" class="deadline">
            <text class="deadline-day">{{ dueDate.day }}</text>
            <text class="deadline-month">{{ dueDate.month }}</text>
          </view>
          <view v-else class="remind-mark">
            <text class="remind-value">{{
              task.lastDone ? fmtDate(task.lastDone) : '未开始'
            }}</text>
            <text class="remind-unit">上次完成</text>
          </view>
        </view>

        <text class="title">{{ task.title }}</text>
        <text v-if="metaLine" class="state" :class="{ 'is-alert': tone === 'overdue' }">{{
          metaLine
        }}</text>
      </view>

      <!-- 关联物件：这是事项详情，物件只做跳转入口，不抢页面 -->
      <view v-if="supply" class="supply">
        <ListCell
          :items="[{ key: 'supply', title: '关联物件', value: supply.title, link: true }]"
          @select="openSupply"
        />
      </view>

      <!-- 节律卡：周期与一次性给时间轴，频次给本轮额度，累计给进度条；提醒型的时间在页首 -->
      <view class="stack">
        <PanelCard v-if="task.type !== 'remind'" :title="rhythmTitle">
          <view class="rhythm-body">
            <!-- 频次：一格一次，实心为已用额度 -->
            <template v-if="task.type === 'frequency'">
              <view v-if="quotaCells" class="quota-grid">
                <view
                  v-for="index in task.quota?.target ?? 0"
                  :key="index"
                  class="quota-cell"
                  :class="{ 'is-filled': index <= (task.quota?.done ?? 0) }"
                />
              </view>
              <view v-else class="progress">
                <view class="progress-fill" :style="{ width: `${quotaPercent}%` }" />
              </view>
              <text class="body-note">{{ quotaNote }}</text>
            </template>

            <!-- 累计：细进度条 + 差额说明 -->
            <template v-else-if="task.type === 'total'">
              <view class="progress">
                <view
                  class="progress-fill"
                  :style="{ width: `${Math.round(ringRatio(task) * 100)}%` }"
                />
              </view>
              <text class="body-note">{{ totalNote }}</text>
            </template>

            <!-- 周期 / 一次性：上次完成 → 今天 → 下次到期 -->
            <view v-else class="axis">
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
          </view>
        </PanelCard>

        <!-- 事项信息：详情页的事实表，类型/类别/周期这些静态定义两列铺开 -->
        <PanelCard v-if="infoRows.length" title="事项信息" :hint="`${infoRows.length} 项`">
          <view class="facts">
            <view v-for="row in infoRows" :key="row.label" class="fact">
              <text class="fact-k">{{ row.label }}</text>
              <text class="fact-v">{{ row.value }}</text>
            </view>
          </view>
        </PanelCard>

        <!-- 执行级字段：每次完成时填，只属于那一次 -->
        <PanelCard
          v-if="task.lastLog?.fields.length"
          title="上次记录"
          :hint="fmtDateTime(task.lastLog.at)"
        >
          <view class="rows">
            <view v-for="field in task.lastLog.fields" :key="field.label" class="row">
              <text class="row-k">{{ field.label }}</text>
              <text class="row-v">{{ field.value }}{{ field.unit ? ` ${field.unit}` : '' }}</text>
            </view>
          </view>
        </PanelCard>

        <PanelCard v-if="task.note" title="备注">
          <text class="note">{{ task.note }}</text>
        </PanelCard>
      </view>
    </template>

    <view v-if="ready" class="bar">
      <view class="bar-inner">
        <view class="bar-actions">
          <view class="bar-main">
            <wd-button type="primary" size="large" block :disabled="barLocked" @click="complete">{{
              primaryText
            }}</wd-button>
          </view>
          <!-- 周期事项最常用的第二个动作，跟完成同一行，不再占一整行 -->
          <view v-if="barMode === 'cycle' && !barLocked" class="bar-skip">
            <wd-button variant="plain" type="info" size="large" block @click="skip"
              >跳过本次</wd-button
            >
          </view>
          <view class="bar-more">
            <wd-button variant="plain" type="info" size="large" block @click="moreVisible = true"
              ><text class="more-dots">···</text></wd-button
            >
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
    <!-- 完成表单：累计的数量、自定义字段一次填完，不再一个字段弹一次窗 -->
    <wd-popup v-model="logVisible" position="bottom" round safe-area-inset-bottom :z-index="1200">
      <view class="log">
        <view class="log-head">
          <text class="log-title">记录本次</text>
          <text class="log-sub">{{ task?.title }}</text>
        </view>
        <view class="log-body">
          <view v-if="task?.type === 'total'" class="log-field">
            <text class="log-k">本次增量</text>
            <wd-input
              v-model="logAmount"
              type="number"
              :placeholder="task.progress?.unit ? `单位 ${task.progress.unit}` : '请输入数量'"
            />
          </view>
          <view v-for="field in task?.fields ?? []" :key="field.label" class="log-field">
            <text class="log-k">{{ field.label }}</text>
            <wd-input
              v-model="logValues[field.label]"
              :placeholder="field.unit ? `单位 ${field.unit}` : '选填'"
            />
          </view>
          <text v-if="task?.fields?.length" class="log-note">留空的字段不记录</text>
        </view>
        <view class="log-foot">
          <view class="log-cancel">
            <wd-button variant="plain" type="info" size="large" block @click="logVisible = false"
              >取消</wd-button
            >
          </view>
          <view class="log-confirm">
            <wd-button type="primary" size="large" block :loading="busy" @click="submitLog"
              >确认完成</wd-button
            >
          </view>
        </view>
      </view>
    </wd-popup>

    <wd-toast selector="detail" />
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui'
import { computed, ref } from 'vue'

import { getSupplies } from '@/api/supply'
import { deleteTask, getTask, getTasks, logTask, pauseTask } from '@/api/task'
import ListCell from '@/components/ListCell.vue'
import PanelCard from '@/components/PanelCard.vue'
import ProgressRing from '@/components/ProgressRing.vue'
import { useTodayStore } from '@/store/modules/today'
import type { Field } from '@/types/field'
import type { TempoTask } from '@/types/task'
import dayjs from '@/utils/date'
import { ringRatio, ringText, typeName } from '@/utils/task-display'

const toast = useToast('detail')
const today = useTodayStore()
const task = ref<TempoTask | null>(null)
/** 请求没回来之前页面是骨架屏，不能直接说「已被删除」 */
const loading = ref(true)
/** 骨架屏收起且拿到数据，才算这页可交互；底栏同理 */
const ready = computed(() => !loading.value && Boolean(task.value))

onLoad(async (query) => {
  const id = typeof query?.id === 'string' ? query.id : ''
  if (!id) {
    loading.value = false
    return
  }
  try {
    task.value = today.upsertTask(await getTask(id))
    /* 详情页只给关联物件的入口，直接跳走会让用户丢掉「这是哪个事项」的上下文 */
    const supplyId = task.value.supplyId
    if (supplyId && !today.findSupplyById(supplyId)) {
      today.setSupplies(await getSupplies())
    }
  } finally {
    loading.value = false
  }
})

const supply = computed(() => {
  const id = task.value?.supplyId
  return id ? today.findSupplyById(id) : null
})

function openSupply() {
  const row = supply.value
  if (!row) {
    return
  }
  uni.navigateTo({ url: `/packageRecord/pages/supply/detail?id=${row.id}` })
}

const tone = computed(() => {
  if (task.value?.stateLabel === '已完成') {
    return 'done'
  }
  return (task.value?.daysLeft ?? 0) < 0 ? 'overdue' : 'normal'
})

/** 环只给三种有进度的类型，提醒页首用上次完成时间，一次性用日期块 */
const ringVisible = computed(
  () =>
    task.value?.type === 'cycle' ||
    task.value?.type === 'frequency' ||
    task.value?.type === 'total',
)

const ringLabel = computed(() => (task.value ? ringText(task.value) : { unit: '', value: '—' }))

const barMode = computed(() => {
  switch (task.value?.type) {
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

/** 已完成或暂停时主按钮留在原位置灰，避免底栏结构跳动 */
const barLocked = computed(() => Boolean(task.value?.completed || task.value?.paused))

/** 低频动作收进底栏「···」：暂停/恢复、编辑、删除 */
const moreVisible = ref(false)
const moreActions = computed(() => {
  const current = task.value
  if (!current) {
    return []
  }
  const actions: { key: string; name: string; color?: string }[] = []
  if (!current.completed && barMode.value !== 'simple') {
    actions.push({ key: 'pause', name: current.paused ? '恢复' : '暂停' })
  }
  actions.push({ key: 'edit', name: '编辑' })
  actions.push({ key: 'remove', name: '删除事项', color: '#e5483b' })
  return actions
})

function onMoreSelect(event: { item: { key?: string } }) {
  switch (event.item.key) {
    case 'pause': {
      pause()
      break
    }
    case 'edit': {
      edit()
      break
    }
    case 'remove': {
      remove()
      break
    }
    default:
  }
}

const primaryText = computed(() => {
  const current = task.value
  if (!current) {
    return ''
  }
  if (current.completed) {
    return '已完成'
  }
  if (current.paused) {
    return '已暂停'
  }
  switch (current.type) {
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

const DATE_TEXT = /^\d{4}-\d{1,2}-\d{1,2}/

/** 接口给的 2026-12-05 统一成 12月5日；不是日期就原样返回 */
function fmtDate(text: string) {
  const iso = text.match(DATE_TEXT)?.[0]
  return iso ? dayjs(iso).format('M月D日') : text
}

/** 带时刻的时间：2026-12-29 09:30 → 12月29日 09:30，没有时刻就只给日期 */
function fmtDateTime(text: string) {
  const iso = text.match(DATE_TEXT)?.[0]
  if (!iso) {
    return text
  }
  const time = text.match(/(\d{1,2}:\d{2})/)?.[1]
  return time ? `${dayjs(iso).format('M月D日')} ${time}` : dayjs(iso).format('M月D日')
}

const todayText = () => dayjs().format('M月D日')

/** 节律节点：上次完成 → 今天 → 下次到期；下次就是今天时合并成一个点 */
const nodes = computed(() => {
  const current = task.value
  if (!current) {
    return []
  }

  const rows: { date: string; key: string; label: string; tone: string }[] = []
  const todayLabel = todayText()
  if (current.lastDone) {
    rows.push({ date: fmtDate(current.lastDone), key: 'last', label: '上次完成', tone: 'is-done' })
  }

  const nextDate = current.nextDue ? fmtDate(current.nextDue) : ''
  /* 暂停期间不倒数：不插「今天」节点，只留上次完成和恢复后的到期日 */
  if (current.paused) {
    if (nextDate) {
      rows.push({ date: nextDate, key: 'next', label: '下次到期', tone: '' })
    }
    return rows
  }
  if (nextDate && nextDate === todayLabel) {
    rows.push({ date: todayLabel, key: 'now', label: '今天到期', tone: 'is-now' })
  } else {
    rows.push({ date: todayLabel, key: 'now', label: '今天', tone: 'is-now' })
    if (nextDate) {
      rows.push({
        date: nextDate,
        key: 'next',
        label: current.type === 'once' ? '截止' : '下次到期',
        tone: 'is-next',
      })
    }
  }

  return rows
})

const rhythmTitle = computed(() => {
  switch (task.value?.type) {
    case 'frequency': {
      return '本轮额度'
    }
    case 'total': {
      return '累计进度'
    }
    case 'once': {
      return '截止'
    }
    default: {
      return '节律'
    }
  }
})

/** 目标次数不多才铺格子，多了铺成点阵就是一片方点，改用细进度条 */
const quotaCells = computed(() => (task.value?.quota?.target ?? 0) <= 8)

const quotaPercent = computed(() => {
  const quota = task.value?.quota
  if (!quota?.target) {
    return 0
  }
  return Math.min(100, Math.round((quota.done / quota.target) * 100))
})

const quotaNote = computed(() => {
  const quota = task.value?.quota
  if (!quota) {
    return ''
  }
  const remains = quota.target - quota.done
  if (remains < 0) {
    return `${quota.period}已完成 ${quota.done} 次，超出 ${-remains} 次`
  }
  if (remains === 0) {
    return `${quota.period}已达标，下一轮自动开始`
  }
  return `${quota.period}还差 ${remains} 次${quota.resetAt ? ` · ${fmtDate(quota.resetAt)} 结算` : ''}`
})

const totalNote = computed(() => {
  const current = task.value
  if (!current?.progress) {
    return ''
  }
  const remains = Math.max(0, current.progress.target - current.progress.value)
  const percent = Math.round(ringRatio(current) * 100)
  return `还差 ${remains} ${current.progress.unit} · 已完成 ${percent}%`
})

/** 提醒型的那一刻：优先 remindDate + remindTime，接口只给 remind 文本时退回解析 */
const remindText = computed(() => {
  const current = task.value
  if (!current) {
    return '未设置'
  }
  if (current.remindDate) {
    return [fmtDate(current.remindDate), current.remindTime].filter(Boolean).join(' ')
  }
  const matched = (current.remind ?? '').match(/^(\d{4}-\d{1,2}-\d{1,2})[ T]?(\d{1,2}:\d{2})?/)
  if (matched) {
    return [fmtDate(matched[1]), matched[2]].filter(Boolean).join(' ')
  }
  return current.remind || '未设置'
})

/**
 * 标题下只留「状态」：完成、逾期、提醒的时间、今天做过的时间。
 * 节律（每 7 天 / 目标 200kg / 一次性）由事项信息与节律卡承担，这里不再复述；
 * 暂停时环里已经写着「暂停」，底栏也是「已暂停」，同样不重复。
 */
const metaLine = computed(() => {
  const current = task.value
  if (!current) {
    return ''
  }
  const parts: string[] = []
  if (current.completed) {
    parts.push('已完成')
  } else if (!current.paused && (current.daysLeft ?? 0) < 0) {
    parts.push(`逾期 ${Math.abs(current.daysLeft ?? 0)} 天`)
  }
  if (current.type === 'remind' && (current.remind || current.remindDate)) {
    parts.push(remindText.value)
  }
  if (current.doneAt && current.stateLabel !== '已完成') {
    parts.push(`今天 ${current.doneAt} 完成`)
  }
  return parts.filter(Boolean).join(' · ')
})

/** 一次性用截止日期大字替代环 */
const dueDate = computed(() => {
  const text = task.value?.periodEnd ?? task.value?.nextDue ?? ''
  const iso = text.match(DATE_TEXT)?.[0]
  if (iso) {
    const date = dayjs(iso)
    return { day: date.format('D'), month: date.format('M月') }
  }
  const cn = text.match(/(?<month>\d{1,2})月(?<day>\d{1,2})日/)
  if (cn?.groups) {
    return { day: cn.groups.day, month: `${cn.groups.month}月` }
  }
  return { day: '--', month: '--' }
})

/**
 * 事项信息：详情页的事实表。类型、类别打头，按类型摊开周期规则与关键日期，
 * 末尾接创建时间和创建时填的字段；页首与节律卡只做摘要，不承担查数。
 */
const infoRows = computed(() => {
  const current = task.value
  if (!current) {
    return []
  }
  const rows: { label: string; value: string }[] = [
    { label: '类型', value: typeName(current.type) },
  ]
  if (current.category) {
    rows.push({ label: '类别', value: current.category })
  }
  if (current.carrier) {
    rows.push({ label: '载体', value: current.carrier })
  }

  switch (current.type) {
    case 'frequency': {
      rows.push(
        { label: '周期口径', value: current.quota?.period ?? current.cycleLabel },
        { label: '目标次数', value: `${current.quota?.target ?? 0} 次` },
        { label: '上次完成', value: fmtDate(current.lastDone ?? '—') },
      )
      break
    }
    case 'total': {
      const unit = current.progress?.unit ?? ''
      rows.push(
        { label: '目标', value: `${current.progress?.target ?? 0} ${unit}` },
        { label: '已记录', value: `${current.progress?.value ?? 0} ${unit}` },
      )
      break
    }
    default: {
      /* 一次性与周期型的动态日期由页首大字和时间轴承载，事实表只留定义 */
      if (current.type === 'cycle') {
        rows.push(
          { label: '周期', value: current.cycle ?? '—' },
          { label: '首次执行', value: fmtDate(current.firstDate ?? '—') },
        )
      }
    }
  }

  if (current.createdAt) {
    rows.push({ label: '创建于', value: fmtDate(current.createdAt) })
  }

  for (const field of current.fields ?? []) {
    rows.push({
      label: field.label,
      value: `${field.value}${field.unit ? ` ${field.unit}` : ''}`,
    })
  }
  return rows
})

const busy = ref(false)
const logVisible = ref(false)
const logAmount = ref('')
const logValues = ref<Record<string, string>>({})

/** 累计型要填数量、带自定义字段要填值；这两类才弹层，其余一键完成 */
const needLogForm = computed(
  () => task.value?.type === 'total' || (task.value?.fields?.length ?? 0) > 0,
)

/** 累计与频次本来就会连着记几笔，记完留在本页；其余类型一次就够，记完回上一页 */
const stayAfterLog = computed(
  () => task.value?.type === 'total' || task.value?.type === 'frequency',
)

function openLog() {
  logAmount.value = ''
  logValues.value = {}
  logVisible.value = true
}

async function submitLog() {
  const current = task.value
  if (!current || busy.value) {
    return
  }
  let amount = 1
  if (current.type === 'total') {
    amount = Number(logAmount.value)
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('请输入大于零的数量')
      return
    }
  }
  /* 空字段不提交，避免把上次的值又写一遍 */
  const fields = (current.fields ?? [])
    .map((field) => ({ ...field, value: (logValues.value[field.label] ?? '').trim() }))
    .filter((field) => field.value)
  await logDone(amount, fields, !stayAfterLog.value)
}

/** leave=false 时留在本页，累计型可以接着记下一笔 */
async function logDone(amount: number, fields: Field[], leave: boolean) {
  const current = task.value
  if (!current || busy.value) {
    return
  }
  busy.value = true
  try {
    task.value = today.upsertTask(
      await logTask({ id: current.id, kind: 'done', fields, valueDelta: amount }),
    )
    logVisible.value = false
    toast.success('已记录')
    if (leave) {
      setTimeout(() => uni.navigateBack(), 600)
    }
  } finally {
    busy.value = false
  }
}

async function complete() {
  const current = task.value
  if (!current || busy.value || barLocked.value) {
    return
  }
  if (needLogForm.value) {
    openLog()
    return
  }
  await logDone(1, [], !stayAfterLog.value)
}

async function skip() {
  const current = task.value
  if (!current || busy.value) return
  /* 跳过会写日志并顺延下次到期，误触代价高，先确认 */
  const confirmed = await new Promise<boolean>((resolve) => {
    uni.showModal({
      title: '跳过本次',
      content: '本次不计完成，下次到期会顺延。',
      confirmText: '跳过',
      success: (res) => resolve(Boolean(res.confirm)),
      fail: () => resolve(false),
    })
  })
  if (!confirmed) return
  busy.value = true
  try {
    task.value = today.upsertTask(await logTask({ id: current.id, kind: 'skipped' }))
    toast.info('已跳过本次')
  } finally {
    busy.value = false
  }
}

async function pause() {
  const current = task.value
  if (!current || busy.value) return
  busy.value = true
  try {
    task.value = today.upsertTask(await pauseTask({ id: current.id, paused: !current.paused }))
    toast.info(task.value.paused ? '已暂停' : '已恢复')
  } finally {
    busy.value = false
  }
}

function edit() {
  if (!task.value) return
  uni.navigateTo({
    url: `/packageRecord/pages/task/create?kind=task&type=${task.value.type}&id=${task.value.id}`,
  })
}

function previewCover() {
  const cover = task.value?.cover
  if (!cover) return
  uni.previewImage({ urls: [cover] })
}

function remove() {
  const current = task.value
  if (!current || busy.value) return
  uni.showModal({
    title: '删除事项',
    content: '删除后仍可在日历查看已有记录。',
    success: async (res) => {
      if (!res.confirm) return
      busy.value = true
      try {
        await deleteTask(current.id)
        const [taskRows, supplyRows] = await Promise.all([getTasks(), getSupplies()])
        today.setTasks(taskRows)
        today.setSupplies(supplyRows)
        toast.success('已删除')
        setTimeout(() => uni.navigateBack(), 400)
      } finally {
        busy.value = false
      }
    },
  })
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 12rpx 32rpx 40rpx;

  /* 有底栏时把内容顶起来；骨架屏与空态没有底栏，不留那截空白 */
  &.is-bar {
    padding-bottom: calc(180rpx + env(safe-area-inset-bottom));
  }
}

/* 页首：所属灰字 → 封面 → 进度环 → 标题 → 状态 */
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

    /* 一次性没有进度，用大字日期占住同一个方框 */
    .deadline {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 240rpx;
      height: 240rpx;

      &-day {
        color: $tempo-ink;
        font-size: 88rpx;
        font-variant-numeric: tabular-nums;
        font-feature-settings: 'tnum';
        font-weight: 600;
        line-height: 1;
      }

      &-month {
        margin-top: 10rpx;
        color: $tempo-ink3;
        font-size: 26rpx;
        line-height: 1.4;
      }
    }

    /* 提醒型：上次完成时间占住同一个方框 */
    .remind-mark {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 240rpx;
      height: 240rpx;

      .remind-value {
        color: $tempo-ink;
        font-size: 44rpx;
        font-variant-numeric: tabular-nums;
        font-feature-settings: 'tnum';
        font-weight: 600;
        line-height: 1.2;
        text-align: center;
      }

      .remind-unit {
        margin-top: 12rpx;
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

/* 关联物件入口：单行卡片，与下面内容卡同宽 */
.supply {
  margin-top: 20rpx;
}

/* 卡片标题与正文内距都由 PanelCard 给，这里只管卡片之间的间距 */
.stack {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-top: 24rpx;
}

/* 节律卡正文：按类型换成时间轴 / 额度格 / 进度条 / 卡内行 */
.rhythm-body {
  display: flex;
  flex-direction: column;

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

  /* 额度：一格一次，实心为已用 */
  .quota-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
  }

  .quota-cell {
    box-sizing: border-box;
    width: 32rpx;
    height: 32rpx;
    border: 1px solid $tempo-line2;
    border-radius: 6rpx;

    &.is-filled {
      border-color: $tempo-ink;
      background: $tempo-ink;
    }
  }

  /* 累计：细进度条 */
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

  /* 卡内唯一一种说明字：额度和进度条下面那句 */
  .body-note {
    display: block;
    margin-top: 20rpx;
    color: $tempo-ink3;
    font-size: 26rpx;
    line-height: 1.5;
  }
}

/* 卡内行：标签灰、值黑右对齐；行距靠相邻行的 margin，首末行贴卡片内距 */
.rows {
  display: flex;
  flex-direction: column;

  .row {
    display: flex;
    gap: 24rpx;
    align-items: baseline;
    justify-content: space-between;

    & + .row {
      margin-top: 20rpx;
    }
  }

  .row-k {
    flex: none;
    color: $tempo-ink3;
    font-size: 28rpx;
    line-height: 1.5;
  }

  .row-v {
    min-width: 0;
    color: $tempo-ink;
    font-size: 30rpx;
    line-height: 1.5;
    text-align: right;
  }
}

.note {
  display: block;
  color: $tempo-ink2;
  font-size: 28rpx;
  line-height: 1.7;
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

/* 完成表单：底部弹层，数量与自定义字段一次填完 */
.log {
  padding: 32rpx 32rpx 24rpx;

  &-head {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }

  &-title {
    color: $tempo-ink;
    font-size: 34rpx;
    font-weight: 600;
    line-height: 1.4;
  }

  &-sub {
    color: $tempo-ink3;
    font-size: 26rpx;
    line-height: 1.4;
  }

  &-body {
    display: flex;
    flex-direction: column;
    gap: 28rpx;
    margin-top: 32rpx;
  }

  &-field {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    padding-bottom: 16rpx;
    border-bottom: 1px solid $tempo-line;
  }

  &-k {
    color: $tempo-ink2;
    font-size: 26rpx;
    line-height: 1.4;
  }

  &-note {
    color: $tempo-ink3;
    font-size: 24rpx;
    line-height: 1.5;
  }

  &-foot {
    display: flex;
    gap: 16rpx;
    margin-top: 36rpx;
  }

  &-cancel {
    flex: 0 0 200rpx;
  }

  &-confirm {
    flex: 1;
    min-width: 0;
  }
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

/* 底栏：主操作吃满剩余宽度，跳过按自身宽度靠右，整栏只有一行高 */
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

  &-skip {
    flex: 0 0 220rpx;
  }

  /* 「···」固定宽度，和主按钮同高，等宽按钮不再分两行 */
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

<style lang="scss">
/* wd-input 默认是灰底带内距的方块，弹层里要和卡片正文一样白底、贴左 */
.log-field {
  --wot-input-padding: 0;
  --wot-input-bg: transparent;
}
</style>
