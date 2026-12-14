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

/** 物件形态各一条 */
export const SEED_THINGS: ThingDraft[] = [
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
  // 其他档案的真实样本：家电、数码、证件各一条，用来看分组和参数表的实际观感
  {
    attrs: [
      { label: '品牌', value: '米家' },
      { label: '型号', value: 'AC-M16-SC' },
      { label: '适用面积', value: '35–60 ㎡' },
      { label: '滤芯', value: '米家通用滤芯' },
      { label: '购入日期', value: '2025-11-11' },
    ],
    category: joinCategory('生活', '家居'),
    form: 'archive',
    note: '滤芯一年一换，米家 App 里能看余量，换的时候直接按型号搜',
    place: '客厅',
    title: '米家空气净化器 4 Pro',
  },
  {
    attrs: [
      { label: '品牌', value: 'Apple' },
      { label: '型号', value: 'MacBook Air 13（M4）' },
      { label: '内存', value: '16GB' },
      { label: '硬盘', value: '512GB' },
      { label: '电池循环', value: '38 次' },
      { label: '保修至', value: '2027-03-02' },
    ],
    category: joinCategory('数码', '设备'),
    form: 'archive',
    note: '教育优惠入的，AppleCare+ 到 2027 年 3 月，续不续到时候再说',
    place: '书桌',
    title: 'MacBook Air 13 M4',
  },
  {
    attrs: [
      { label: '品牌', value: 'AOC' },
      { label: '型号', value: 'Q27G3XMN' },
      { label: '面板', value: '27 英寸 2K 165Hz' },
      { label: '接口', value: 'DP ×2 / HDMI ×2' },
      { label: 'VESA', value: '100 × 100 mm' },
    ],
    category: joinCategory('数码', '设备'),
    form: 'archive',
    note: '原装支架太占桌面，换了升降臂，孔距按 100×100 买就行',
    place: '书桌',
    title: 'AOC 27 英寸 2K 显示器',
  },
  {
    attrs: [
      { label: '签发机关', value: '陕西省公安厅出入境管理局' },
      { label: '有效期', value: '2023-06 至 2033-06' },
      { label: '页数', value: '48 页' },
      { label: '签发地', value: '陕西 西安' },
    ],
    category: joinCategory('证件', '证件'),
    form: 'archive',
    note: '办签证看剩余有效期是否满 6 个月，空白页也留够两页',
    place: '随身',
    title: '普通护照',
  },
  // 衣橱演示样本：档案型不进首页，只是让衣橱页有内容可看，验收后整段删掉
  {
    attrs: [
      { label: '裤长', value: '96' },
      { label: '腰围', value: '78' },
      { label: '臀围', value: '96' },
      { label: '大腿围', value: '58' },
      { label: '脚口', value: '18' },
      { label: '材质', value: '棉' },
      { label: '版型', value: '直筒' },
    ],
    category: joinCategory('衣物', '裤子'),
    form: 'archive',
    note: '优衣库，穿两年了，臀围偏紧',
    place: '衣柜',
    title: '直筒牛仔裤',
  },
  {
    attrs: [
      { label: '肩宽', value: '44' },
      { label: '胸围', value: '104' },
      { label: '衣长', value: '72' },
      { label: '袖长', value: '60' },
      { label: '领围', value: '39' },
      { label: '材质', value: '牛津纺' },
    ],
    category: joinCategory('衣物', '上衣'),
    form: 'archive',
    note: '网购按胸围选就行',
    place: '衣柜',
    title: '白牛津纺衬衫',
  },
  {
    attrs: [
      { label: '脚长', value: '250' },
      { label: '标准码', value: '41' },
      { label: '楦宽', value: '标准' },
      { label: '鞋型', value: '低帮' },
    ],
    category: joinCategory('衣物', '鞋'),
    form: 'archive',
    note: '偏大一码，平时 40 也能穿',
    place: '衣柜',
    title: '白色帆布鞋',
  },
  {
    attrs: [
      { label: '帽围', value: '56' },
      { label: '材质', value: '羊毛' },
    ],
    category: joinCategory('衣物', '配饰'),
    form: 'archive',
    note: '冬天出门戴',
    place: '随身',
    title: '黑色针织帽',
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
