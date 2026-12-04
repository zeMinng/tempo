import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { TempoItem } from '@/types/item'

/** 今天看板的静态数据与操作；接口接入后由 /app/dashboard/today 替换初始值 */
export const useTodayStore = defineStore('today', () => {
  const overdueList = ref<TempoItem[]>([
    {
      category: '家居',
      createdAt: '2025-09-12',
      cycle: '每 90 天（间隔天数）',
      cycleLabel: '每 90 天 · 阿泽',
      daysLeft: -5,
      firstDate: '2025-09-12',
      id: 'o1',
      lastDone: '8月31日',
      nextDue: '11月29日',
      note: '型号 RO-400G，滤芯收在阳台柜第二层。',
      periodEnd: '11-29',
      periodStart: '08-31',
      remind: '提前 3 天 09:00',
      stateLabel: '逾期 5 天',
      tags: '耗材',
      title: '换净水器滤芯',
      totalDays: 90,
      type: 'cycle',
    },
    {
      category: '车辆',
      cycle: '每 6 个月（间隔天数）',
      cycleLabel: '每 6 个月',
      daysLeft: -2,
      firstDate: '2024-12-03',
      id: 'o2',
      lastDone: '6月3日',
      nextDue: '12月2日',
      note: '上次里程 42,600 km，间隔 5,000 km 或 6 个月，先到为准。',
      periodEnd: '12-02',
      periodStart: '06-03',
      remind: '提前 7 天 09:00',
      stateLabel: '逾期 2 天',
      tags: '保养',
      title: '汽车保养',
      totalDays: 180,
      type: 'cycle',
    },
  ])

  const mustDoList = ref<TempoItem[]>([
    {
      category: '植物',
      cycle: '每 7 天（间隔天数）',
      cycleLabel: '每 7 天',
      daysLeft: 0,
      firstDate: '2026-11-06',
      id: 'm1',
      lastDone: '11月28日',
      nextDue: '12月4日',
      note: '见干见湿，土表两指深干了再浇，忌积水。',
      periodEnd: '12-04',
      periodStart: '11-28',
      remind: '提前 1 天 09:00',
      stateLabel: '今天',
      tags: '阳台',
      title: '浇绿萝',
      totalDays: 7,
      type: 'cycle',
    },
    {
      category: '家居',
      cycle: '每周五（日历周期）',
      cycleLabel: '每周五',
      daysLeft: 0,
      id: 'm2',
      lastDone: '11月28日',
      nextDue: '12月4日',
      periodEnd: '12-04',
      periodStart: '11-28',
      remind: '提前 1 天 09:00',
      stateLabel: '今天',
      tags: '清洁',
      title: '换床单',
      totalDays: 7,
      type: 'cycle',
    },
    {
      category: '证件',
      cycleLabel: '2026-12-04 · 证件',
      daysLeft: 0,
      id: 'm3',
      nextDue: '2026-12-04',
      note: '换证需体检报告与一寸白底照片，可提前 90 天办理。',
      periodEnd: '2026-12-04',
      periodStart: '2020-12-04',
      remind: '提前 90 / 30 / 7 天',
      stateLabel: '今天',
      tags: '长期',
      title: '驾驶证到期',
      type: 'deadline',
    },
  ])

  const dueTodayList = ref<TempoItem[]>([
    {
      category: '家居',
      cycle: '每月 4 日（日历周期）',
      cycleLabel: '每月 4 日',
      daysLeft: 0,
      firstDate: '2026-06-04',
      id: 'd1',
      lastDone: '11月4日',
      nextDue: '12月4日',
      periodEnd: '12-04',
      periodStart: '11-04',
      remind: '提前 1 天 09:00',
      stateLabel: '今天',
      title: '洗空调滤网',
      totalDays: 30,
      type: 'cycle',
    },
    {
      category: '订阅',
      cycleLabel: '2026-12-04 · 订阅',
      daysLeft: 0,
      id: 'd2',
      nextDue: '2026-12-04',
      note: '2TB 年付，到期前 7 天提醒。',
      periodEnd: '2026-12-04',
      periodStart: '2025-12-04',
      remind: '提前 7 天 09:00',
      stateLabel: '今天',
      title: '云盘续费',
      type: 'deadline',
    },
  ])

  /** 未来 7 天内会到的事，只用于「节律」视图演示 */
  const upcomingList = ref<TempoItem[]>([
    {
      category: '车辆',
      cycleLabel: '每 30 天',
      daysLeft: 2,
      id: 'u1',
      lastDone: '11月6日',
      nextDue: '12月6日',
      periodEnd: '12-06',
      periodStart: '11-06',
      stateLabel: '2 天后',
      tags: '清洁',
      title: '洗车',
      totalDays: 30,
      type: 'cycle',
    },
    {
      category: '居家',
      cycleLabel: '每 90 天',
      daysLeft: 5,
      id: 'u2',
      lastDone: '9月8日',
      nextDue: '12月9日',
      periodEnd: '12-09',
      periodStart: '09-08',
      stateLabel: '5 天后',
      tags: '五金',
      title: '换厨房龙头起泡器',
      totalDays: 90,
      type: 'cycle',
    },
    {
      category: '植物',
      cycleLabel: '每 7 天',
      daysLeft: 7,
      id: 'u3',
      lastDone: '12月4日',
      nextDue: '12月11日',
      periodEnd: '12-11',
      periodStart: '12-04',
      stateLabel: '7 天后',
      tags: '阳台',
      title: '浇龟背竹',
      totalDays: 7,
      type: 'cycle',
    },
  ])

  const doneList = ref<TempoItem[]>([
    {
      category: '植物',
      cycle: '每 7 天（间隔天数）',
      cycleLabel: '09:12',
      daysLeft: 7,
      firstDate: '2026-11-06',
      id: 'c1',
      lastDone: '今天 09:12',
      nextDue: '12月11日',
      note: '见干见湿，土表两指深干了再浇，忌积水。',
      periodEnd: '12-11',
      periodStart: '12-04',
      remind: '提前 1 天 09:00',
      stateLabel: '已完成',
      tags: '阳台',
      title: '浇龟背竹',
      totalDays: 7,
      type: 'cycle',
    },
    {
      category: '生活',
      cycleLabel: '08:40',
      daysLeft: 0,
      id: 'c2',
      nextDue: '2027-01-04',
      periodEnd: '2027-01-04',
      periodStart: '2026-12-04',
      stateLabel: '已完成',
      title: '交电费',
      type: 'deadline',
    },
  ])

  const todayCount = computed(() => mustDoList.value.length + dueTodayList.value.length)
  const overdueCount = computed(() => overdueList.value.length)

  function findById(id: string): TempoItem | null {
    const all = [
      ...overdueList.value,
      ...mustDoList.value,
      ...dueTodayList.value,
      ...doneList.value,
    ]
    return all.find((row) => row.id === id) ?? null
  }

  /** 完成后移出当前分组、落到今日已完成；循环事项的下一轮由接口计算 */
  function finish(item: TempoItem) {
    for (const list of [overdueList, mustDoList, dueTodayList]) {
      const index = list.value.findIndex((row) => row.id === item.id)
      if (index !== -1) {
        list.value.splice(index, 1)
        break
      }
    }
    const now = new Date()
    const stamp = `${`${now.getHours()}`.padStart(2, '0')}:${`${now.getMinutes()}`.padStart(2, '0')}`
    doneList.value.unshift({ ...item, cycleLabel: stamp, stateLabel: '已完成' })
  }

  return {
    doneList,
    dueTodayList,
    findById,
    finish,
    mustDoList,
    overdueCount,
    overdueList,
    todayCount,
    upcomingList,
  }
})
