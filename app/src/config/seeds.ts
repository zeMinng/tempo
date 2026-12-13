/**
 * 联调用的种子数据：新增页支持几种形态，这里就各来一条。
 *
 * 写成草稿（ThingDraft / ItemDraft），由 store 的 thingFrom / itemFrom 转成完整对象，
 * 口径和用户在新增页填出来的完全一致。删的时候整个文件删掉、store 里两行初始化回空数组即可。
 *
 * 命名规则：名称与备注都写「测试管物件-<形态>」，需要填值的地方统一加「-值」后缀。
 */

import { joinCategory } from './dict'

import type { ItemDraft, ThingDraft } from '@/types/item'

/** 相对今天偏移 N 天的纯日期：草稿只认 YYYY-MM-DD，页面同样不碰时间戳 */
function offsetDate(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const VALUE = '测试管物件-测试档案-值'

/** 三种物件形态各一条 */
export const SEED_THINGS: ThingDraft[] = [
  {
    attrs: [
      { label: '尺寸', value: VALUE },
      { label: '材质', value: VALUE },
    ],
    category: joinCategory('生活', '家居'),
    form: 'archive',
    note: '测试管物件-测试档案',
    place: '主卧',
    title: '测试管物件-测试档案',
  },
  {
    category: joinCategory('生活', '清洁'),
    form: 'replace',
    lastAt: offsetDate(-20),
    note: '测试管物件-测试更换',
    place: '主卫',
    replaceDays: 90,
    title: '测试管物件-测试更换',
  },
  {
    category: joinCategory('生活', '洗护'),
    channel: VALUE,
    daysPerUnit: 30,
    form: 'consume',
    lastAt: offsetDate(-25),
    note: '测试管物件-测试消耗',
    place: '浴室柜',
    price: 59,
    spec: VALUE,
    stock: 2,
    title: '测试管物件-测试消耗',
  },
]

/** 五种事项类型各一条 */
export const SEED_ITEMS: ItemDraft[] = [
  {
    category: joinCategory('生活', '家居'),
    cycleDays: 7,
    note: '测试管物件-测试周期',
    title: '测试管物件-测试周期',
    type: 'cycle',
  },
  {
    category: joinCategory('健康', '运动'),
    note: '测试管物件-测试频次',
    quotaPeriod: '本周',
    quotaTarget: 3,
    title: '测试管物件-测试频次',
    type: 'frequency',
  },
  {
    category: joinCategory('学习', '阅读'),
    note: '测试管物件-测试累计',
    title: '测试管物件-测试累计',
    totalTarget: 100,
    totalUnit: '页',
    type: 'total',
  },
  {
    category: joinCategory('证件', '证件'),
    note: '测试管物件-测试提醒',
    remindDate: offsetDate(1),
    remindTime: '09:00',
    title: '测试管物件-测试提醒',
    type: 'remind',
  },
  {
    category: joinCategory('数码', '设备'),
    deadline: offsetDate(3),
    note: '测试管物件-测试单次',
    title: '测试管物件-测试单次',
    type: 'once',
  },
]
