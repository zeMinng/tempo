/**
 * 静态字典：类别、位置、档案参数模板。
 *
 * 这些值最终由后端字典表下发（admin 维护），现在先写死在这里，
 * 页面只认这份形状，接口接入时整份替换即可，不必改调用方。
 */

export interface DictNode {
  label: string
  children: string[]
}

/** 一级 / 二级类别，顺序即首页「类别」分组的默认序列 */
export const CATEGORY_TREE: DictNode[] = [
  { children: ['家居', '洗护', '个护', '清洁', '缴费'], label: '生活' },
  { children: ['饮食', '用药', '运动', '体检'], label: '健康' },
  { children: ['车辆', '电动车'], label: '交通' },
  { children: ['咖啡', '食材'], label: '饮食' },
  { children: ['阳台', '室内'], label: '植物' },
  { children: ['阅读', '课程'], label: '学习' },
  { children: ['驾照', '证件', '会员'], label: '证件' },
  { children: ['设备', '配件'], label: '数码' },
  // 衣橱的筛选胶囊按这一级的叶子取，顺序即胶囊顺序
  { children: ['上衣', '裤子', '鞋', '外套', '配饰'], label: '衣物' },
]

/** 物件的载体位置，档案型必填、其余选填 */
export const PLACES = [
  '主卧',
  '次卧',
  '主卫',
  '次卫',
  '浴室柜',
  '厨房',
  '客厅',
  '阳台',
  '书桌',
  '工位',
  '储物间',
  '衣柜',
  '随身',
]

/** 档案型参数模板，字段取自 docs/物件档案与首页重构.md 第 6 节 */
export const ATTR_TEMPLATES: { label: string; fields: string[] }[] = [
  {
    fields: ['裤长', '腰围', '臀围', '大腿围', '前裆', '后裆', '脚口', '材质', '版型'],
    label: '裤子',
  },
  { fields: ['肩宽', '胸围', '衣长', '袖长', '领围', '材质', '版型'], label: '上衣' },
  { fields: ['脚长', '标准码', '楦宽', '鞋型'], label: '鞋' },
  { fields: ['指围', '腕围', '帽围'], label: '配件' },
  { fields: ['品牌', '型号', '功率', '购入日期'], label: '家电' },
]

/** 把一级、二级拼成库里存的两级路径，与假数据同一口径：`生活 › 洗护` */
export function joinCategory(root: string, leaf: string): string {
  return [root, leaf].filter(Boolean).join(' › ')
}

export function childrenOf(root: string): string[] {
  return CATEGORY_TREE.find((node) => node.label === root)?.children ?? []
}
