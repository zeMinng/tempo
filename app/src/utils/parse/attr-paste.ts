/**
 * 参数项粘贴解析：把外部（商品页 / AI 整理稿）的「名称：值」文本拆成参数行。
 * 纯函数，不碰页面状态、不读剪贴板、不调接口，页面只负责把结果塞进表单。
 */
export interface AttrPair {
  label: string
  value: string
}

export interface ParsedAttrs {
  /** 拆出来的参数行 */
  rows: AttrPair[]
  /** 没认出名称和值的片段，原样返回，由页面决定怎么提示 */
  missed: string[]
}

/** 分隔符只认这四种：淘宝参数、AI 整理稿基本都是冒号或制表符 */
const PASTE_SEP = /[:：=\t]/

/** 断行符：用户贴的常是「尺码：180/100A，后中长：118，…」一整句，逗号也要切 */
const LINE_SPLIT = /[\n\r；;，,、]+/

/** 列表标记：「- 尺码：M」「2. 颜色：黑色」开头那截，剥掉但别动「750蓬松度」 */
const LIST_MARK = /^\s*(?:[-*·•]\s*|\d{1,2}[.、)]\s*)/

/** 名称超过这个长度基本是整段话或链接，不当参数 */
const MAX_LABEL_LENGTH = 20

/** 一段文字拆成一条参数：首个分隔符前是名称，其余整段是值（值里再有冒号不动） */
function splitLine(raw: string): AttrPair | null {
  const line = raw.replace(LIST_MARK, '').trim()
  /* 链接里的 https: 会被当成冒号，先挡住 */
  if (!line || /^https?:\/\//i.test(line)) {
    return null
  }
  const index = line.search(PASTE_SEP)
  if (index <= 0) {
    return null
  }
  const label = line.slice(0, index).trim()
  /* 句末句号不是值的一部分；小数点不动 */
  const value = line
    .slice(index + 1)
    .trim()
    .replace(/[。]+$/, '')
  return label && label.length <= MAX_LABEL_LENGTH ? { label, value } : null
}

/** 没带分隔符的片段：拼回上一条的值，前面没有行才算没认出来 */
function attachPiece(piece: string, rows: AttrPair[], missed: string[]) {
  const last = rows[rows.length - 1]
  if (last) {
    last.value = last.value ? `${last.value}，${piece}` : piece
  } else {
    missed.push(piece)
  }
}

/**
 * 解析粘贴文本：能拆成「名称：值」的进 rows，拆不出来的进 missed。
 * 值里本身可能带逗号（「聚酯纤维，羽绒」），所以逗号切出来的碎段会拼回上一个值。
 */
export function parseAttrs(text: string): ParsedAttrs {
  const rows: AttrPair[] = []
  const missed: string[] = []
  for (const raw of String(text ?? '').split(LINE_SPLIT)) {
    const row = splitLine(raw)
    if (row) {
      rows.push(row)
    } else {
      const piece = raw.replace(LIST_MARK, '').trim()
      if (piece) {
        attachPiece(piece, rows, missed)
      }
    }
  }
  return { rows, missed }
}

/**
 * 把解析结果合进现有参数行：同名只覆盖值，不重复加行；没认出来的按名称塞进去、值留空。
 * 新行由页面用 `create` 造，id 之类的页面字段不归这里管。
 */
export function mergeAttrs<T extends AttrPair>(
  rows: T[],
  parsed: ParsedAttrs,
  create: (pair: AttrPair) => T,
): { added: number; updated: number } {
  let added = 0
  let updated = 0
  for (const pair of parsed.rows) {
    const hit = rows.find((row) => row.label.trim() === pair.label)
    if (hit) {
      if (pair.value) {
        hit.value = pair.value
      }
      updated += 1
    } else {
      rows.push(create(pair))
      added += 1
    }
  }
  for (const line of parsed.missed) {
    rows.push(create({ label: line.slice(0, MAX_LABEL_LENGTH), value: '' }))
  }
  return { added, updated }
}
