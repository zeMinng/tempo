import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { TempoItem, TempoRecord, TempoThing } from '@/types/item'

/** 今天的 YYYY-MM-DD，日历与记录共用同一个自然日口径 */
function todayKey(): string {
  const now = new Date()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function stamp(): string {
  const now = new Date()
  const hour = `${now.getHours()}`.padStart(2, '0')
  const minute = `${now.getMinutes()}`.padStart(2, '0')
  return `${hour}:${minute}`
}

/** 完成日 + N 天；假数据阶段直接按实际日期推 */
function addDays(days: number): string {
  const day = new Date()
  day.setDate(day.getDate() + days)
  return `${day.getMonth() + 1}月${day.getDate()}日`
}

/** 物件剩余天数：更换型按「间隔 − 已用」推，消耗型直接读预估剩余 */
function remainingOf(thing: TempoThing): number {
  if (thing.form === 'consume') {
    return thing.daysLeft ?? 0
  }
  return (thing.spanDays ?? 0) - (thing.usedDays ?? 0)
}

function togglePause(item: TempoItem) {
  item.paused = !item.paused
  item.stateLabel = item.paused ? '已暂停' : '今天'
}

/**
 * 完成一次 = 写一条记录（这里只落在内存），事项本身按类型更新：
 * 周期项顺延并留在节律面板，频次累计推进额度，提醒与一次性做完离场
 */
function finish(item: TempoItem) {
  const at = stamp()
  item.doneAt = at
  item.lastDone = `今天 ${at}`

  if (item.type === 'cycle') {
    const total = item.totalDays ?? 7
    item.daysLeft = total
    item.nextDue = addDays(total)
    item.stateLabel = `${total} 天后`
    return
  }

  if (item.type === 'frequency' && item.quota) {
    item.quota.done += 1
    item.stateLabel = `${item.quota.period} ${item.quota.done}/${item.quota.target}`
    return
  }

  if (item.type === 'total' && item.progress) {
    item.progress.value += 1
    item.stateLabel = `${item.progress.value}/${item.progress.target} ${item.progress.unit}`
    return
  }

  item.stateLabel = '已完成'
}

/** 跳过本次：写一条 skipped 记录并顺延，不填执行字段 */
function skip(item: TempoItem) {
  if (item.type !== 'cycle') {
    return
  }
  const total = item.totalDays ?? 7
  item.daysLeft = total
  item.nextDue = addDays(total)
  item.stateLabel = `${total} 天后`
}

/** 今天看板的静态数据与操作；接口接入后由 /app/dashboard/today 替换初始值 */
export const useTodayStore = defineStore('today', () => {
  /** 唯一数据源：四层面板都从这里派生，不各自维护列表 */
  const items = ref<TempoItem[]>([
    // ── 周期：逾期 ────────────────────────────────
    {
      category: '生活 › 家居',
      createdAt: '2025-09-12',
      cycle: '每 90 天',
      cycleLabel: '每 90 天',
      daysLeft: -5,
      fields: [
        { label: '滤芯型号', value: 'RO-400G' },
        { label: '安装位置', value: '橱柜下方' },
      ],
      firstDate: '2025-09-12',
      id: 'o1',
      lastDone: '9月1日',
      lastLog: {
        at: '9月1日 10:20',
        fields: [
          { label: '滤芯型号', value: 'RO-400G' },
          { label: '出水流量', unit: 'L/min', value: '1.2' },
        ],
      },
      nextDue: '11月30日',
      note: '滤芯收在阳台柜第二层。更换后先放水 3 分钟再喝。',
      periodEnd: '11-30',
      periodStart: '09-01',
      remind: '提前 3 天 09:00',
      stateLabel: '逾期 5 天',
      tags: '耗材',
      title: '换净水器滤芯',
      totalDays: 90,
      type: 'cycle',
    },
    {
      category: '交通 › 车辆',
      createdAt: '2024-12-03',
      cycle: '每 180 天',
      cycleLabel: '每 180 天',
      daysLeft: -2,
      fields: [
        { label: '机油规格', value: '5W-30' },
        { label: '上次里程', unit: 'km', value: '42600' },
      ],
      firstDate: '2024-12-03',
      id: 'o2',
      lastDone: '6月5日',
      lastLog: {
        at: '6月5日 15:40',
        fields: [
          { label: '里程', unit: 'km', value: '42600' },
          { label: '金额', unit: '元', value: '680' },
        ],
      },
      nextDue: '12月3日',
      note: '间隔 5,000 km 或 6 个月，以先到者为准。',
      periodEnd: '12-03',
      periodStart: '06-05',
      remind: '提前 7 天 09:00',
      stateLabel: '逾期 2 天',
      tags: '保养',
      title: '汽车保养',
      totalDays: 180,
      type: 'cycle',
    },
    {
      category: '生活 › 家居',
      createdAt: '2025-09-12',
      cycle: '每 90 天',
      cycleLabel: '每 90 天',
      daysLeft: -5,
      fields: [
        { label: '滤芯型号', value: 'RO-400G' },
        { label: '安装位置', value: '橱柜下方' },
      ],
      firstDate: '2025-09-12',
      id: 'o1',
      lastDone: '9月1日',
      lastLog: {
        at: '9月1日 10:20',
        fields: [
          { label: '滤芯型号', value: 'RO-400G' },
          { label: '出水流量', unit: 'L/min', value: '1.2' },
        ],
      },
      nextDue: '11月30日',
      note: '滤芯收在阳台柜第二层。更换后先放水 3 分钟再喝。',
      periodEnd: '11-30',
      periodStart: '09-01',
      remind: '提前 3 天 09:00',
      stateLabel: '逾期 5 天',
      tags: '耗材',
      title: '换净水器滤芯',
      totalDays: 90,
      type: 'cycle',
    },
    {
      category: '交通 › 车辆',
      createdAt: '2024-12-03',
      cycle: '每 180 天',
      cycleLabel: '每 180 天',
      daysLeft: -2,
      fields: [
        { label: '机油规格', value: '5W-30' },
        { label: '上次里程', unit: 'km', value: '42600' },
      ],
      firstDate: '2024-12-03',
      id: 'o2',
      lastDone: '6月5日',
      lastLog: {
        at: '6月5日 15:40',
        fields: [
          { label: '里程', unit: 'km', value: '42600' },
          { label: '金额', unit: '元', value: '680' },
        ],
      },
      nextDue: '12月3日',
      note: '间隔 5,000 km 或 6 个月，以先到者为准。',
      periodEnd: '12-03',
      periodStart: '06-05',
      remind: '提前 7 天 09:00',
      stateLabel: '逾期 2 天',
      tags: '保养',
      title: '汽车保养',
      totalDays: 180,
      type: 'cycle',
    },
    {
      category: '生活 › 家居',
      createdAt: '2025-09-12',
      cycle: '每 90 天',
      cycleLabel: '每 90 天',
      daysLeft: -5,
      fields: [
        { label: '滤芯型号', value: 'RO-400G' },
        { label: '安装位置', value: '橱柜下方' },
      ],
      firstDate: '2025-09-12',
      id: 'o1',
      lastDone: '9月1日',
      lastLog: {
        at: '9月1日 10:20',
        fields: [
          { label: '滤芯型号', value: 'RO-400G' },
          { label: '出水流量', unit: 'L/min', value: '1.2' },
        ],
      },
      nextDue: '11月30日',
      note: '滤芯收在阳台柜第二层。更换后先放水 3 分钟再喝。',
      periodEnd: '11-30',
      periodStart: '09-01',
      remind: '提前 3 天 09:00',
      stateLabel: '逾期 5 天',
      tags: '耗材',
      title: '换净水器滤芯',
      totalDays: 90,
      type: 'cycle',
    },
    {
      category: '交通 › 车辆',
      createdAt: '2024-12-03',
      cycle: '每 180 天',
      cycleLabel: '每 180 天',
      daysLeft: -2,
      fields: [
        { label: '机油规格', value: '5W-30' },
        { label: '上次里程', unit: 'km', value: '42600' },
      ],
      firstDate: '2024-12-03',
      id: 'o2',
      lastDone: '6月5日',
      lastLog: {
        at: '6月5日 15:40',
        fields: [
          { label: '里程', unit: 'km', value: '42600' },
          { label: '金额', unit: '元', value: '680' },
        ],
      },
      nextDue: '12月3日',
      note: '间隔 5,000 km 或 6 个月，以先到者为准。',
      periodEnd: '12-03',
      periodStart: '06-05',
      remind: '提前 7 天 09:00',
      stateLabel: '逾期 2 天',
      tags: '保养',
      title: '汽车保养',
      totalDays: 180,
      type: 'cycle',
    },

    // ── 周期：今天到期 ────────────────────────────
    {
      category: '植物 › 阳台',
      createdAt: '2026-11-06',
      cycle: '每 7 天',
      cycleLabel: '每 7 天',
      daysLeft: 0,
      fields: [
        { label: '位置', value: '客厅南窗' },
        { label: '盆径', unit: 'cm', value: '18' },
      ],
      firstDate: '2026-11-06',
      id: 'm1',
      lastDone: '11月28日',
      lastLog: {
        at: '11月28日 19:05',
        fields: [
          { label: '是否施肥', value: '否' },
          { label: '浇水量', unit: 'ml', value: '400' },
        ],
      },
      nextDue: '12月5日',
      note: '见干见湿，土表两指深干了再浇，忌积水。',
      periodEnd: '12-05',
      periodStart: '11-28',
      remind: '提前 1 天 09:00',
      stateLabel: '今天',
      tags: '阳台',
      title: '浇绿萝',
      totalDays: 7,
      type: 'cycle',
    },
    {
      category: '生活 › 家居',
      createdAt: '2026-06-04',
      cycle: '每 30 天',
      cycleLabel: '每 30 天',
      daysLeft: 0,
      firstDate: '2026-06-04',
      id: 'd1',
      lastDone: '11月5日',
      nextDue: '12月5日',
      periodEnd: '12-05',
      periodStart: '11-05',
      remind: '提前 1 天 09:00',
      stateLabel: '今天',
      title: '洗空调滤网',
      totalDays: 30,
      type: 'cycle',
    },

    // ── 周期：未来 ────────────────────────────────
    {
      category: '交通 › 电动车',
      carrier: '小牛 U1',
      createdAt: '2026-10-08',
      cycle: '每 4 天',
      cycleLabel: '每 4 天',
      daysLeft: 1,
      fields: [
        { label: '电池', value: '48V 24Ah' },
        { label: '上次里程', unit: 'km', value: '3820' },
      ],
      firstDate: '2026-10-08',
      id: 'r1',
      lastDone: '12月2日',
      lastLog: {
        at: '12月2日 21:10',
        fields: [
          { label: '充电前里程', unit: 'km', value: '3764' },
          { label: '充电时长', unit: '小时', value: '6.5' },
          { label: '距上次骑行', unit: 'km', value: '56' },
        ],
      },
      nextDue: '12月6日',
      note: '低于 30% 再充，充到跳灯即拔，避免整夜浮充。',
      periodEnd: '12-06',
      periodStart: '12-02',
      remind: '提前 1 天 20:00',
      stateLabel: '明天',
      title: '电动车充电',
      totalDays: 4,
      type: 'cycle',
    },
    {
      category: '交通 › 车辆',
      createdAt: '2026-08-07',
      cycle: '每 30 天',
      cycleLabel: '每 30 天',
      daysLeft: 2,
      firstDate: '2026-08-07',
      id: 'r2',
      lastDone: '11月7日',
      nextDue: '12月7日',
      periodEnd: '12-07',
      periodStart: '11-07',
      stateLabel: '2 天后',
      tags: '户外',
      title: '洗车',
      totalDays: 30,
      type: 'cycle',
    },
    {
      category: '生活 › 家居',
      createdAt: '2026-06-01',
      cycle: '每 7 天',
      cycleLabel: '每 7 天',
      daysLeft: 3,
      firstDate: '2026-06-01',
      id: 'r3',
      lastDone: '12月1日',
      nextDue: '12月8日',
      periodEnd: '12-08',
      periodStart: '12-01',
      stateLabel: '3 天后',
      tags: '清洁',
      title: '换床单',
      totalDays: 7,
      type: 'cycle',
    },
    {
      category: '生活 › 家居',
      createdAt: '2026-09-11',
      cycle: '每 90 天',
      cycleLabel: '每 90 天',
      daysLeft: 5,
      firstDate: '2026-09-11',
      id: 'r4',
      lastDone: '9月11日',
      nextDue: '12月10日',
      periodEnd: '12-10',
      periodStart: '09-11',
      stateLabel: '5 天后',
      tags: '五金',
      title: '换龙头起泡器',
      totalDays: 90,
      type: 'cycle',
    },
    {
      category: '植物 › 阳台',
      createdAt: '2026-09-20',
      cycle: '每 7 天',
      cycleLabel: '每 7 天',
      daysLeft: 7,
      doneAt: '09:12',
      fields: [
        { label: '位置', value: '书房东窗' },
        { label: '盆径', unit: 'cm', value: '24' },
      ],
      firstDate: '2026-09-20',
      id: 'r5',
      lastDone: '今天 09:12',
      lastLog: {
        at: '今天 09:12',
        fields: [
          { label: '是否施肥', value: '否' },
          { label: '浇水量', unit: 'ml', value: '600' },
        ],
      },
      nextDue: '12月12日',
      note: '叶片发黏说明有介壳虫，用湿布擦。',
      periodEnd: '12-12',
      periodStart: '12-05',
      stateLabel: '7 天后',
      tags: '阳台',
      title: '浇龟背竹',
      totalDays: 7,
      type: 'cycle',
    },
    {
      category: '生活 › 个护',
      createdAt: '2026-09-17',
      cycle: '每 90 天',
      cycleLabel: '每 90 天',
      daysLeft: 11,
      firstDate: '2026-09-17',
      id: 'r6',
      lastDone: '9月17日',
      nextDue: '12月16日',
      periodEnd: '12-16',
      periodStart: '09-17',
      stateLabel: '11 天后',
      tags: '耗材',
      title: '换牙刷头',
      totalDays: 90,
      type: 'cycle',
    },

    // ── 频次 ─────────────────────────────────────
    {
      category: '健康 › 运动',
      createdAt: '2026-11-02',
      cycleLabel: '每周 3 次',
      daysLeft: 2,
      id: 'f1',
      lastDone: '今天 07:30',
      nextDue: '12月7日',
      quota: { done: 1, period: '本周', resetAt: '12月7日', target: 3 },
      stateLabel: '本周 1/3',
      title: '运动',
      type: 'frequency',
    },
    {
      category: '健康 › 饮食',
      createdAt: '2026-11-20',
      cycleLabel: '每天 8 杯',
      daysLeft: 0,
      id: 'f2',
      lastDone: '今天 15:20',
      quota: { done: 5, period: '今天', target: 8 },
      stateLabel: '今天 5/8',
      title: '喝水',
      type: 'frequency',
    },

    // ── 累计 ─────────────────────────────────────
    {
      category: '学习 › 阅读',
      createdAt: '2026-01-05',
      cycleLabel: '今年 20 本',
      id: 't1',
      progress: { target: 20, unit: '本', value: 7 },
      stateLabel: '7/20 本',
      title: '读 20 本书',
      type: 'total',
    },
    {
      category: '健康 › 运动',
      createdAt: '2026-03-01',
      cycleLabel: '今年 100 km',
      id: 't2',
      progress: { target: 100, unit: 'km', value: 62 },
      stateLabel: '62/100 km',
      title: '跑步 100 km',
      type: 'total',
    },

    // ── 提醒 ─────────────────────────────────────
    {
      category: '健康 › 用药',
      createdAt: '2026-11-10',
      cycleLabel: '每天 2 次',
      doneAt: '08:10',
      id: 'n1',
      lastDone: '今天 08:10',
      nextDue: '今晚 21:00',
      remind: '早 8:00 / 晚 21:00',
      stateLabel: '已完成',
      title: '吃药',
      type: 'remind',
    },
    {
      category: '健康 › 体检',
      createdAt: '2026-10-12',
      cycleLabel: '每周 2 次',
      id: 'n2',
      lastDone: '12月3日 20:15',
      remind: '晚 20:00',
      stateLabel: '2 天前',
      title: '量血压',
      type: 'remind',
    },

    // ── 一次性 ───────────────────────────────────
    {
      category: '生活 › 缴费',
      createdAt: '2026-11-25',
      cycleLabel: '单次',
      daysLeft: 5,
      id: 's1',
      nextDue: '12月10日',
      note: '本月用电 186 度。',
      periodEnd: '12月10日',
      remind: '提前 3 天 09:00',
      stateLabel: '还剩 5 天',
      title: '交电费',
      type: 'once',
    },
    {
      category: '证件 › 驾照',
      createdAt: '2020-12-20',
      cycleLabel: '单次',
      daysLeft: 15,
      id: 's2',
      nextDue: '12月20日',
      note: '需体检报告与一寸白底照片，可提前 90 天办理。',
      periodEnd: '12月20日',
      remind: '提前 30 / 7 天',
      stateLabel: '还剩 15 天',
      title: '驾驶证换证',
      type: 'once',
    },
  ])

  /**
   * 物件：首页第一、二层的数据源。更换型与周期性事项一对一（itemId 指回去），
   * 消耗型只在这里，不生成固定事项
   */
  const things = ref<TempoThing[]>([
    {
      category: '生活 › 洗护',
      form: 'replace',
      id: 'th-towel',
      lastAt: '9月20日',
      place: '主卫',
      spanDays: 90,
      title: '主卫毛巾',
      usedDays: 78,
    },
    {
      category: '生活 › 洗护',
      form: 'replace',
      id: 'th-brush',
      itemId: 'r6',
      place: '主卫',
      spanDays: 90,
      title: '电动牙刷头',
      usedDays: 86,
    },
    {
      category: '生活 › 家居',
      form: 'replace',
      id: 'th-filter',
      itemId: 'o1',
      place: '厨房',
      spanDays: 90,
      title: '净水器滤芯',
      usedDays: 95,
    },
    {
      category: '生活 › 家居',
      form: 'replace',
      id: 'th-sheet',
      itemId: 'r3',
      place: '主卧',
      spanDays: 7,
      title: '床单',
      usedDays: 7,
    },
    {
      category: '生活 › 洗护',
      form: 'replace',
      id: 'th-razor',
      place: '主卫',
      spanDays: 60,
      title: '剃须刀头',
      usedDays: 66,
    },
    {
      category: '生活 › 洗护',
      form: 'replace',
      id: 'th-bathtowel',
      place: '主卫',
      spanDays: 180,
      title: '浴巾',
      usedDays: 150,
    },
    {
      category: '生活 › 洗护',
      form: 'consume',
      id: 'th-cleanser',
      lastAt: '9月12日',
      lastPrice: 109,
      place: '浴室柜',
      price: 89,
      spanDays: 82,
      daysLeft: 12,
      stock: 0,
      title: '洗面奶',
    },
    {
      category: '生活 › 洗护',
      daysLeft: 3,
      form: 'consume',
      id: 'th-toothpaste',
      place: '浴室柜',
      price: 26,
      spanDays: 60,
      stock: 1,
      title: '牙膏',
    },
    {
      category: '生活 › 清洁',
      daysLeft: 40,
      form: 'consume',
      id: 'th-laundry',
      place: '阳台',
      price: 59,
      spanDays: 120,
      stock: 2,
      title: '洗衣液',
    },
    {
      category: '饮食 › 咖啡',
      daysLeft: 0,
      form: 'consume',
      id: 'th-coffee',
      lastAt: '11月8日',
      lastPrice: 78,
      place: '厨房',
      price: 88,
      spanDays: 30,
      stock: 0,
      title: '咖啡豆',
    },
  ])

  /** 第 1 层：周期项里逾期与今天到期的，一屏 4 张正好两行 */
  const actionableList = computed(() =>
    items.value
      .filter((row) => row.type === 'cycle' && !row.doneAt && (row.daysLeft ?? 1) <= 0)
      .toSorted((left, right) => (left.daysLeft ?? 0) - (right.daysLeft ?? 0)),
  )

  /** 第 2 层：周期 / 频次 / 累计全部常驻，已完成也不消失 */
  const rhythmList = computed(() => {
    const groupOrder: Record<string, number> = { cycle: 0, frequency: 1, total: 2 }
    return items.value
      .filter((row) => row.type === 'cycle' || row.type === 'frequency' || row.type === 'total')
      .toSorted((left, right) => {
        const leftLeft = left.daysLeft ?? 999
        const rightLeft = right.daysLeft ?? 999
        if (leftLeft !== rightLeft) {
          return leftLeft - rightLeft
        }
        return (groupOrder[left.type] ?? 9) - (groupOrder[right.type] ?? 9)
      })
  })

  /** 第 3 层：提醒与一次性，完成即离场 */
  const todoList = computed(() =>
    items.value.filter((row) => (row.type === 'remind' || row.type === 'once') && !row.doneAt),
  )

  /** 第 4 层：今天已完成，按时间倒序 */
  const doneList = computed(() =>
    items.value
      .filter((row) => Boolean(row.doneAt))
      .toSorted((left, right) => (right.doneAt ?? '').localeCompare(left.doneAt ?? '')),
  )

  const overdueCount = computed(
    () => actionableList.value.filter((row) => (row.daysLeft ?? 0) < 0).length,
  )
  const dueCount = computed(() => actionableList.value.length - overdueCount.value)

  /** 今天该动：逾期的、今天到期的、已经用完该补的，都从这里进第一层 */
  const actionThings = computed(() =>
    things.value
      .filter((row) => !row.paused && !row.doneAt && remainingOf(row) <= 0)
      .toSorted((left, right) => remainingOf(left) - remainingOf(right)),
  )

  /** 节律：还在周期里的物件常驻，完成也不消失，只是顺延到下一轮 */
  const rhythmThings = computed(() =>
    things.value
      .filter((row) => !row.paused && remainingOf(row) > 0)
      .toSorted((left, right) => remainingOf(left) - remainingOf(right)),
  )

  /** 头部「N 件该补」：一周内会用完的消耗品，含已经用完的 */
  const refillThings = computed(() =>
    things.value.filter((row) => row.form === 'consume' && (row.daysLeft ?? 0) <= 7),
  )

  /** 今天已完成的物件，与事项的完成记录合并进第四层 */
  const doneThings = computed(() =>
    things.value
      .filter((row) => Boolean(row.doneAt))
      .toSorted((left, right) => (right.doneAt ?? '').localeCompare(left.doneAt ?? '')),
  )

  /** 历史记录：日历回看只读这一份，事项后来怎么改都不影响已写入的快照 */
  const records = ref<TempoRecord[]>([
    {
      category: '植物 › 阳台',
      date: '2026-11-28',
      id: 'h281',
      time: '19:05',
      title: '浇绿萝',
      type: 'cycle',
      status: 'done',
    },
    {
      category: '交通 › 车辆',
      date: '2026-11-30',
      id: 'h301',
      time: '10:20',
      title: '洗车',
      type: 'cycle',
      status: 'done',
    },
    {
      category: '健康 › 用药',
      date: '2026-11-30',
      id: 'h302',
      time: '21:00',
      title: '吃药',
      type: 'remind',
      status: 'done',
    },
    {
      category: '健康 › 用药',
      date: '2026-12-01',
      id: 'h011',
      time: '08:00',
      title: '吃药',
      type: 'remind',
      status: 'done',
    },
    {
      category: '生活 › 家居',
      date: '2026-12-01',
      id: 'h012',
      time: '10:05',
      title: '换床单',
      type: 'cycle',
      status: 'done',
    },
    {
      category: '植物 › 阳台',
      date: '2026-12-01',
      id: 'h013',
      time: '19:20',
      title: '浇龟背竹',
      type: 'cycle',
      fields: [{ label: '是否施肥', value: '否' }],
      status: 'done',
    },
    {
      category: '健康 › 用药',
      date: '2026-12-02',
      id: 'h021',
      time: '08:05',
      title: '吃药',
      type: 'remind',
      status: 'done',
    },
    {
      category: '健康 › 体检',
      date: '2026-12-02',
      id: 'h022',
      time: '20:15',
      title: '量血压',
      type: 'remind',
      status: 'done',
    },
    {
      category: '交通 › 电动车',
      date: '2026-12-02',
      fields: [
        { label: '充电前里程', unit: 'km', value: '3764' },
        { label: '充电时长', unit: '小时', value: '6.5' },
      ],
      id: 'h023',
      time: '21:10',
      title: '电动车充电',
      type: 'cycle',
      status: 'done',
    },
    {
      category: '健康 › 用药',
      date: '2026-12-03',
      id: 'h031',
      time: '08:10',
      title: '吃药',
      type: 'remind',
      status: 'done',
    },
    {
      category: '交通 › 车辆',
      date: '2026-12-03',
      id: 'h032',
      time: '15:40',
      title: '汽车保养',
      type: 'cycle',
      status: 'skipped',
    },
    {
      category: '健康 › 体检',
      date: '2026-12-03',
      id: 'h033',
      time: '20:15',
      title: '量血压',
      type: 'remind',
      status: 'done',
    },
    {
      category: '健康 › 运动',
      date: '2026-12-04',
      id: 'h041',
      time: '07:30',
      title: '运动',
      type: 'frequency',
      status: 'done',
    },
    {
      category: '健康 › 用药',
      date: '2026-12-04',
      id: 'h042',
      time: '08:10',
      title: '吃药',
      type: 'remind',
      status: 'done',
    },
    {
      category: '生活 › 家居',
      date: '2026-12-04',
      id: 'h043',
      time: '10:30',
      title: '洗空调滤网',
      type: 'cycle',
      status: 'done',
    },
    {
      category: '植物 › 阳台',
      date: '2026-12-04',
      id: 'h044',
      time: '19:05',
      title: '浇绿萝',
      type: 'cycle',
      fields: [
        { label: '是否施肥', value: '否' },
        { label: '浇水量', unit: 'ml', value: '400' },
      ],
      status: 'done',
    },
  ])

  /** 今天完成的项实时转成记录，日历里立刻能看到 */
  const todayRecords = computed<TempoRecord[]>(() =>
    doneList.value.map((row) => ({
      category: row.category,
      date: todayKey(),
      fields: row.lastLog?.fields,
      id: `today-${row.id}`,
      status: 'done' as const,
      time: row.doneAt ?? '',
      title: row.title,
      type: row.type,
    })),
  )

  /** 某天的记录：今天取实时数据，历史取快照，按时间倒序 */
  function recordsOf(date: string): TempoRecord[] {
    const merged = date === todayKey() ? [...todayRecords.value] : []
    merged.push(...records.value.filter((row) => row.date === date))
    return merged.toSorted((left, right) => right.time.localeCompare(left.time))
  }

  /** 月历打点用：历史日期 + 今天 */
  const recordDates = computed<Set<string>>(() => {
    const set = new Set(records.value.map((row) => row.date))
    set.add(todayKey())
    return set
  })

  /** 一次动作写一条事件；接口接上后换成 POST /app/things/{id}/logs */
  function writeThingRecord(thing: TempoThing, at: string) {
    records.value.push({
      category: thing.category,
      date: todayKey(),
      id: `thing-${thing.id}-${at}`,
      status: 'done',
      time: at,
      title: thing.title,
      type: thing.form === 'consume' ? 'once' : 'cycle',
    })
  }

  /** 换了：已用天数归零，关联的周期事项一起顺延 */
  function replaceThing(thing: TempoThing) {
    const at = stamp()
    thing.usedDays = 0
    thing.doneAt = at
    thing.lastAt = '今天'

    const item = thing.itemId ? items.value.find((row) => row.id === thing.itemId) : undefined
    if (item) {
      item.daysLeft = item.totalDays ?? 0
      item.lastDone = `今天 ${at}`
      item.stateLabel = `${item.totalDays ?? 0} 天后`
    }
    writeThingRecord(thing, at)
  }

  /** 用完了：剩余归零并扣掉一件，留在第一层等补货 */
  function finishThing(thing: TempoThing) {
    const at = stamp()
    thing.daysLeft = 0
    thing.stock = Math.max(0, (thing.stock ?? 0) - 1)
    thing.lastAt = '今天'
    writeThingRecord(thing, at)
  }

  /** 又买了一瓶：库存加一，按单件天数重新计时 */
  function restockThing(thing: TempoThing) {
    const at = stamp()
    thing.stock = (thing.stock ?? 0) + 1
    thing.daysLeft = thing.spanDays ?? 0
    thing.doneAt = at
    thing.lastAt = '今天'
    writeThingRecord(thing, at)
  }

  function findById(id: string): TempoItem | null {
    return items.value.find((row) => row.id === id) ?? null
  }

  return {
    actionThings,
    actionableList,
    doneList,
    doneThings,
    dueCount,
    findById,
    finish,
    finishThing,
    items,
    overdueCount,
    recordDates,
    recordsOf,
    refillThings,
    remainingOf,
    replaceThing,
    restockThing,
    rhythmList,
    rhythmThings,
    skip,
    things,
    todoList,
    togglePause,
  }
})
