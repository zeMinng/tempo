<template>
  <view class="page">
    <view class="body-inner">
      <wd-form
        ref="formRef"
        :model="form"
        :schema="formSchema"
        value-align="left"
        error-type="message"
        size="large"
        border
        center
        custom-class="form-card"
      >
        <!-- 一、是什么：所有形态都躲不开的几项 -->
        <wd-form-item prop="title" title="名称" required>
          <wd-input
            v-model="form.title"
            clearable
            :maxlength="40"
            :placeholder="titlePlaceholder"
          />
        </wd-form-item>

        <wd-form-item title="图片">
          <view class="cover">
            <view v-if="form.cover" class="cover-box">
              <image class="cover-img" :src="form.cover" mode="aspectFill" @click="previewCover" />
              <view class="cover-del" @click.stop="clearCover">
                <wd-icon name="close" size="22rpx" />
              </view>
            </view>
            <view v-else class="cover-box cover-add" @click="pickCover">
              <wd-icon name="camera" size="40rpx" />
              <text class="cover-tip">{{ uploading ? '上传中' : '选图' }}</text>
            </view>
          </view>
        </wd-form-item>

        <wd-form-item
          title="类别"
          is-link
          :value="categoryText"
          placeholder="请选择"
          @click="categoryShow = true"
        />

        <!-- 二、怎么记：形态由入口页定死，这里按形状表只渲染这一种要的字段 -->
        <template v-for="row in shapeRows" :key="row.title">
          <wd-form-item
            v-if="row.kind === 'pick'"
            :title="row.title"
            :prop="row.prop ?? row.model"
            is-link
            :value="pickText(row)"
            :placeholder="row.placeholder"
            @click="openPick(row)"
          />
          <wd-form-item v-else :title="row.title" :prop="row.prop ?? row.model">
            <wd-input
              v-model="form[row.model!]"
              custom-class="form-input"
              :type="row.kind === 'digit' ? 'digit' : 'text'"
              :maxlength="row.maxlength"
              :placeholder="row.placeholder"
            >
              <template v-if="row.suffix" #suffix>
                <text class="unit">{{ row.suffix }}</text>
              </template>
            </wd-input>
          </wd-form-item>
        </template>

        <!-- 三、附加：不折叠，字段就排下去，省掉一层「点开才看得见」 -->
        <!-- 参数区自成一块：组头交代是什么，行是小块，添加同宽的虚线块 -->
        <wd-form-item prop="attrs" :title-width="0" value-align="left">
          <view class="attrs">
            <view class="attrs-head">
              <view class="attrs-head-left">
                <text class="attrs-title">{{ attrTitle }}</text>
                <view class="attrs-tip">
                  <wd-popover
                    v-model="hintOpen"
                    :content="attrHint"
                    placement="bottom-start"
                    show-close
                  >
                    <wd-icon name="question-circle" size="30rpx" />
                  </wd-popover>
                </view>
              </view>
              <text class="attrs-count">{{ attrList.length }} 项</text>
            </view>

            <view v-for="(row, index) in attrList" :key="row.id" class="attr-box">
              <wd-input
                v-model="row.label"
                custom-class="attr-key"
                :placeholder="isSupply ? '如 尺寸' : '如 距离'"
              />
              <view class="attr-split" />
              <wd-input v-model="row.value" custom-class="attr-value" placeholder="填值" />
              <view class="attr-del" @click="removeAttr(index)">
                <wd-icon name="close" size="26rpx" />
              </view>
            </view>

            <view class="attr-actions">
              <view class="attr-add" @click="addAttr">
                <text class="attr-add-text">＋ 添加参数</text>
              </view>
              <view class="attr-add attr-paste" @click="openPaste">
                <text class="attr-add-text">粘贴参数</text>
              </view>
            </view>
          </view>
        </wd-form-item>

        <wd-form-item :title-width="0" value-align="left">
          <view class="note">
            <text class="note-label">备注</text>
            <wd-textarea
              v-model="form.note"
              :maxlength="200"
              :placeholder="notePlaceholder"
              show-word-limit
            />
          </view>
        </wd-form-item>
      </wd-form>
    </view>
    <view class="submit">
      <wd-button type="primary" size="large" block :loading="saving" @click="save">保存</wd-button>
    </view>

    <!--
      行只负责显示 :value 和箭头，弹层自己收值：
      单级列表用 wd-picker 的滚轮（modelValue 按列给，单列就包一层数组），两级的类别用 wd-cascader。
    -->
    <wd-cascader
      v-model="categoryValue"
      v-model:visible="categoryShow"
      :options="categoryOptions"
      title="类别"
      @confirm="onCategoryConfirm"
    />
    <wd-picker
      :model-value="placeValue"
      v-model:visible="placeShow"
      :columns="placeColumns"
      title="位置"
      @confirm="onPlaceConfirm"
    />
    <wd-picker
      :model-value="periodValue"
      v-model:visible="periodShow"
      :columns="periodColumns"
      title="本轮周期"
      @confirm="onPeriodConfirm"
    />
    <wd-picker
      :model-value="templateValue"
      v-model:visible="templateShow"
      :columns="templateColumns"
      title="参数模板"
      @confirm="onTemplateConfirm"
    />

    <!--
      粘贴面板：剪贴板能直接拆成「名称：值」就不弹它，拆不出来才让用户在这里手动改
    -->
    <wd-popup v-model="pasteShow" position="bottom" round :z-index="1200">
      <view class="paste">
        <text class="paste-title">粘贴参数</text>
        <text class="paste-tip">有图？复制这句发给 AI</text>
        <view class="paste-prompt">
          <text class="paste-prompt-text">{{ PASTE_PROMPT }}</text>
          <text class="paste-copy" @click="copyPrompt">{{ pasted ? '已复制' : '复制' }}</text>
        </view>
        <view class="paste-box">
          <wd-textarea
            v-model="pasteText"
            :maxlength="1000"
            :placeholder="PASTE_SAMPLE"
            show-word-limit
          />
        </view>
        <view class="paste-actions">
          <text v-if="pastePreview" class="paste-preview">将填入 {{ pastePreview }} 项</text>
          <wd-button type="primary" size="large" block @click="confirmPaste">填入参数</wd-button>
        </view>
      </view>
    </wd-popup>

    <wd-datetime-picker
      v-model="picker.value"
      v-model:visible="picker.show"
      type="date"
      :title="dateTitle"
      :min-date="dateMin"
      :max-date="dateMax"
      @confirm="onDateConfirm"
      @cancel="picker.show = false"
    />
    <wd-datetime-picker
      :model-value="form.remindTime"
      v-model:visible="timeShow"
      type="time"
      title="提醒时刻"
      @confirm="onTimeConfirm"
      @cancel="timeShow = false"
    />

    <wd-toast selector="item-create" />
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { type FormSchema, useToast } from '@wot-ui/ui'
import { computed, reactive, ref } from 'vue'

import { createProfileArchive, getProfileArchive, updateProfileArchive } from '@/api/profile'
import { createSupply } from '@/api/supply'
import { createTask, getTask, updateTask } from '@/api/task'
import { uploadImage } from '@/api/upload'
import { joinCategory } from '@/config/dict'
import {
  type AttrRow,
  type FormState,
  LABEL_BY_FORM,
  LABEL_BY_TYPE,
  NOTE_HINTS,
  PERIODS,
  SHAPE_ROWS,
  type ShapeRow,
  TITLE_SAMPLES,
} from '@/packageRecord/constants/task-form'
import { useProfileDictionaryStore } from '@/store/modules/dict/profile'
import { useTodayStore } from '@/store/modules/today'
import { useArchiveStore } from '@/store/modules/user/archive'
import type { Field } from '@/types/field'
import type { SupplyForm } from '@/types/supply'
import type { TaskType } from '@/types/task'
import dayjs from '@/utils/date'
import { mergeAttrs, parseAttrs } from '@/utils/parse/attr-paste'

const toast = useToast('item-create')

const today = useTodayStore()
const archives = useArchiveStore()
const profileDictionary = useProfileDictionaryStore()

/** 入口页把 kind / form / type 带在 query 上，这里只落形态，其余交给 initView */
onLoad((query) => {
  kind.value = query?.kind === 'task' ? 'task' : 'supply'

  if (isSupply.value) {
    const nextForm = query?.form as SupplyForm | undefined
    if (nextForm && LABEL_BY_FORM[nextForm]) {
      supplyForm.value = nextForm
    }
  } else {
    const type = query?.type as TaskType | undefined
    if (type && LABEL_BY_TYPE[type]) {
      taskType.value = type
    }
  }

  initView(typeof query?.id === 'string' ? query.id : '')
})

/** 页面唯一入口：字典、回填、默认参数行、标题都在这收口 */
async function initView(id: string) {
  await loadDictionary()

  if (id) {
    await fillExisting(id)
  }

  // 新建档案先垫一行：参数项是必填，只放一个虚线按钮没人知道要点它
  if (formKey.value === 'archive' && !form.attrs.length) {
    addAttr()
  }

  // 状态落定后再报标题：setup 阶段报的那次会被 onLoad 覆盖，白闪一下
  uni.setNavigationBarTitle({ title: navTitle.value })
}

/** 类别、位置、模板缺任一组才去拉；拉不到只提示，不拦着填表 */
async function loadDictionary() {
  const { categories, places, templates } = profileDictionary
  if (categories.length && places.length && templates.length) {
    return
  }
  try {
    await profileDictionary.init()
  } catch {
    toast.error('类别加载失败，请稍后重试')
  }
}

/** 带 id 进来：事项和档案各填各的，形态以服务端回来的为准 */
async function fillExisting(id: string) {
  if (isSupply.value) {
    // 只有档案在编辑态复用这页，更换和消耗不在本页改
    if (formKey.value !== 'archive') {
      return
    }
    const archive = await getProfileArchive(id)
    archives.upsert(archive)
    editingArchiveId.value = String(archive.id)
    form.title = archive.title
    form.placeCode = archive.placeCode ?? ''
    form.place = archive.place ?? ''
    form.note = archive.note ?? ''
    form.cover = archive.cover ?? ''
    form.attrs = toRows(archive.attrs)
    applyCategory(archive.categoryCode, archive.category)
    return
  }

  const task = today.upsertTask(await getTask(id))
  editingTaskId.value = id
  taskType.value = task.type
  form.title = task.title
  form.note = task.note ?? ''
  form.cover = task.cover ?? ''
  form.fields = toRows(task.fields)
  form.cycleDays = String(task.cycleDays ?? 7)
  form.quotaPeriod = task.quotaPeriod ?? '本周'
  form.quotaTarget = String(task.quotaTarget ?? 3)
  form.totalTarget = String(task.totalTarget ?? 100)
  form.totalUnit = task.totalUnit ?? '次'
  form.deadline = task.deadline ?? ''
  form.remindDate = task.remindDate ?? ''
  form.remindTime = task.remindTime?.slice(0, 5) ?? '09:00'
  applyCategory(task.categoryCode, task.category)
}

/** 编码翻回一级/二级名：字典里找不到就退回服务端存的展示路径 */
function applyCategory(code?: string, path?: string) {
  form.categoryCode = code ?? ''
  const root = profileDictionary.categories.find((node) => node.code === form.categoryCode)
  const parent = profileDictionary.categories.find((node) =>
    node.children.some((leaf) => leaf.code === form.categoryCode),
  )
  const saved = path?.split('›').map((part) => part.trim()) ?? []
  form.categoryRoot = root?.label ?? parent?.label ?? saved[0] ?? ''
  form.categoryLeaf =
    parent?.children.find((leaf) => leaf.code === form.categoryCode)?.label ?? saved[1] ?? ''
  categoryValue.value = form.categoryCode
}

let attrSeed = 0

/** 服务端来的字段换成带 id 的行；unit 等附加属性原样带着，编辑时不会丢 */
function toRows(fields?: Field[]): AttrRow[] {
  return (fields ?? []).map((field) => ({ ...field, id: `attr-${attrSeed++}` }))
}

/** 回服务端时摘掉 id：只留名称和值（以及原有的单位），空行丢弃 */
function rowsToPayload(rows: AttrRow[]): Field[] {
  return rows
    .filter((row) => row.label.trim() && row.value.trim())
    .map((row) => {
      const field: Field = { label: row.label.trim(), value: row.value.trim() }
      if (row.unit) {
        field.unit = row.unit
      }
      return field
    })
}

/** 只写了一半的行：有名称没值、或有值没名称，都算没填完 */
function halfFilled(rows: AttrRow[]): AttrRow[] {
  return rows.filter((row) => Boolean(row.label.trim()) !== Boolean(row.value.trim()))
}

/**
 * 入口页把类型选好再进来，本页只负责填表单；状态一律存原始值，展示名再查表
 */
const kind = ref<'task' | 'supply'>('supply')
const supplyForm = ref<SupplyForm>('replace')
const taskType = ref<TaskType>('cycle')
const editingArchiveId = ref<string | null>(null)
const editingTaskId = ref<string | null>(null)

const isSupply = computed(() => kind.value === 'supply')

/** 8 形态共用这一个键：行配置、标题、校验、保存分支都拿它判断 */
const formKey = computed(() => (isSupply.value ? supplyForm.value : taskType.value))

/** 本形态要渲染的那几行，直接查形状表 */
const shapeRows = computed(() => SHAPE_ROWS[formKey.value])

/**
 * 标题只由这一处派生：档案单独叫「新增档案」——它不进首页、也不催提醒，
 * 其余带上是物件还是事项，回退时一眼知道刚才在填什么。
 */
const navTitle = computed(() => {
  if (formKey.value === 'archive') {
    return editingArchiveId.value ? '编辑档案' : '新增登记'
  }
  return isSupply.value
    ? `新增物件 · ${LABEL_BY_FORM[supplyForm.value]}`
    : `${editingTaskId.value ? '编辑' : '新增'}事项 · ${LABEL_BY_TYPE[taskType.value]}`
})

const titlePlaceholder = computed(() => `例如 ${TITLE_SAMPLES[formKey.value] ?? ''}`)
const notePlaceholder = computed(() =>
  isSupply.value
    ? (NOTE_HINTS[formKey.value] ?? '收在哪、注意什么，写一句就够')
    : '为什么要做、做到什么算完，写一句就够',
)

/**
 * 一级 + 二级合成一行显示，点开是级联两列。
 * 没选时返回空串，让 placeholder 去画灰字——返回「选择」会被当成真值，颜色比别的占位深。
 */
const categoryText = computed(() => {
  if (!form.categoryRoot) {
    return ''
  }
  return form.categoryLeaf ? `${form.categoryRoot} › ${form.categoryLeaf}` : form.categoryRoot
})

const form = reactive<FormState>({
  attrs: [],
  categoryCode: '',
  categoryLeaf: '',
  categoryRoot: '',
  channel: '',
  /* 封面图地址：上传后拿到的服务端地址，留空表示不放图 */
  cover: '',
  /* 数字一律存字符串，wd-input 只认字符串；落库前在 save 里转 Number */
  cycleDays: '7',
  daysPerUnit: '30',
  deadline: '',
  /** 事项的自定义字段，与物件的 attrs 分开存，切的形态不同互不干扰 */
  fields: [],
  lastAt: '',
  note: '',
  place: '',
  placeCode: '',
  price: '',
  quotaPeriod: '本周',
  quotaTarget: '3',
  remindDate: '',
  remindTime: '09:00',
  replaceDays: '90',
  spec: '',
  stock: '0',
  title: '',
  totalTarget: '100',
  totalUnit: '次',
})

const templateLabel = ref('')
const templateCode = ref('')

/** 参数区说明默认收着，点问号才展开 */
const hintOpen = ref(false)

/**
 * 校验照登录表单的写法：wd-form 收 schema、form-item 收 prop，
 * 报错由 error-type="message" 画在字段下面。少了 prop 那一步，
 * validate 只会返回 valid:false，页面上一个红字都没有，看着就是「点了没反应」。
 */
const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)

const formSchema: FormSchema = {
  validate(model) {
    const issues: { message: string; path: (string | number)[] }[] = []
    if (!String(model.title ?? '').trim()) {
      issues.push({ message: '起个名字', path: ['title'] })
    }
    /* 只校验当前形态真正显示的那几行 */
    if (formKey.value === 'replace' && Number(model.replaceDays) < 1) {
      issues.push({ message: '至少 1 天', path: ['replaceDays'] })
    }
    if (formKey.value === 'consume' && Number(model.daysPerUnit) < 1) {
      issues.push({ message: '至少 1 天', path: ['daysPerUnit'] })
    }
    if (formKey.value === 'cycle' && Number(model.cycleDays) < 1) {
      issues.push({ message: '至少 1 天', path: ['cycleDays'] })
    }
    if (formKey.value === 'frequency' && Number(model.quotaTarget) < 1) {
      issues.push({ message: '至少 1 次', path: ['quotaTarget'] })
    }
    if (formKey.value === 'frequency' && Number(model.quotaTarget) > 100) {
      issues.push({ message: '每轮最多 100 次', path: ['quotaTarget'] })
    }
    if (formKey.value === 'total' && Number(model.totalTarget) < 1) {
      issues.push({ message: '至少 1', path: ['totalTarget'] })
    }
    if (formKey.value === 'once' && !model.deadline) {
      issues.push({ message: '请选择截止日期', path: ['deadline'] })
    }
    /* 参数块是自绘多行输入，红字统一挂在这一项上；写了一半的行先报，档案再报缺项 */
    const rows: AttrRow[] = (isSupply.value ? model.attrs : model.fields) ?? []
    const filled = rows.filter((row) => row.label.trim() || row.value.trim())
    if (halfFilled(filled).length) {
      issues.push({ message: '参数名和值都要填', path: ['attrs'] })
    } else if (formKey.value === 'archive' && !filled.length) {
      issues.push({ message: '至少填一项参数', path: ['attrs'] })
    }
    return issues
  },
}

/* ── 日期：字符串进、字符串出，页面不碰时间戳 ───────── */

const picker = reactive({ show: false, target: '', value: Date.now() })

/** 同一个日期面板被三处复用，标题跟着当前字段走，别永远是「选择日期」 */
const dateTitle = computed(() => {
  if (picker.target === 'remindDate') {
    return '提醒日期'
  }
  if (picker.target === 'deadline') {
    return '截止日期'
  }
  return formKey.value === 'consume' ? '购买日期' : '上次更换'
})

const TEN_YEARS_AGO = new Date(new Date().getFullYear() - 10, 0, 1).getTime()
const TEN_YEARS_LATER = new Date(new Date().getFullYear() + 10, 11, 31, 23, 59, 59).getTime()

function startOfToday(): number {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function endOfToday(): number {
  const date = new Date()
  date.setHours(23, 59, 59, 999)
  return date.getTime()
}

/** 已经发生的事（上次更换、购买）不选未来；约定的事（提醒、截止）不选过去 */
const dateMin = computed(() => (picker.target === 'lastAt' ? TEN_YEARS_AGO : startOfToday()))
const dateMax = computed(() => (picker.target === 'lastAt' ? endOfToday() : TEN_YEARS_LATER))

/** 只写日期不写时间，跨年才带年份：今年的「12月13日」最短也最好认 */
function humanDate(iso: string, fallback: string): string {
  if (!iso) {
    return fallback
  }
  const date = dayjs(iso)
  return date.year() === dayjs().year() ? date.format('M月D日') : date.format('YYYY年M月D日')
}

function openDate(target: 'deadline' | 'lastAt' | 'remindDate') {
  const current = form[target]
  picker.target = target
  picker.value = current ? dayjs(current).valueOf() : Date.now()
  picker.show = true
}

function onDateConfirm() {
  const { target } = picker
  if (target === 'deadline' || target === 'lastAt' || target === 'remindDate') {
    form[target] = dayjs(picker.value).format('YYYY-MM-DD')
  }
  picker.show = false
}

/* ── 单选：单级列表用 wd-select-picker，两级类别用 wd-cascader ───────── */

function toColumns(labels: string[]) {
  return labels.map((label) => ({ label, value: label }))
}

const placeShow = ref(false)
const periodShow = ref(false)
const templateShow = ref(false)
const categoryShow = ref(false)
const timeShow = ref(false)

/** 位置选错了要能退回去，列表第一项给个「不填」，值存空串 */
const placeColumns = computed(() => [
  { label: '不填', value: '' },
  ...profileDictionary.places.map((place) => ({ label: place.label, value: place.value })),
])
const periodColumns = computed(() => toColumns(PERIODS))
/** 滚轮的 modelValue 是数组（按列给值），单列就包一层 */
const periodValue = computed(() => [form.quotaPeriod])
const placeValue = computed(() => [form.placeCode])
const templateValue = computed(() => (templateCode.value ? [templateCode.value] : []))
const templateColumns = computed(() =>
  profileDictionary.templates.map((template) => ({ label: template.label, value: template.code })),
)

/**
 * 类别两级，wd-cascader 一屏两列点完，不用先弹一级再等二级。
 * value 用下标拼：一级「证件」和它下面的二级「证件」同名，直接用文字会撞值，回显就落错叶子。
 */
const categoryOptions = computed(() =>
  profileDictionary.categories.map((node) => ({
    children: node.children.map((leaf) => ({
      text: leaf.label,
      value: leaf.code,
    })),
    text: node.label,
    value: node.code,
  })),
)

/** 记住选中的叶子值，下次打开直接停在上次那一列；文字从 confirm 的 selectedOptions 里取 */
const categoryValue = ref<string | number>('')

function onCategoryConfirm(payload: {
  value: string | number
  selectedOptions: { text?: string; value?: string | number }[]
}) {
  const { selectedOptions } = payload
  form.categoryRoot = selectedOptions[0]?.text ?? ''
  form.categoryLeaf =
    selectedOptions.length > 1 ? (selectedOptions[selectedOptions.length - 1]?.text ?? '') : ''
  form.categoryCode = String(selectedOptions[selectedOptions.length - 1]?.value ?? '')
}

function onPlaceConfirm(payload: { value: (string | number)[] }) {
  const code = String(payload.value?.[0] ?? '')
  form.placeCode = code
  form.place = profileDictionary.places.find((place) => place.value === code)?.label ?? ''
}

function onPeriodConfirm(payload: { value: (string | number)[] }) {
  form.quotaPeriod = String(payload.value?.[0] ?? '本周')
}

function onTemplateConfirm(payload: { value: (string | number)[] }) {
  const code = String(payload.value?.[0] ?? '')
  const template = profileDictionary.templates.find((row) => row.code === code)
  if (!template) {
    return
  }
  const { label } = template

  /* 换模板等于重填参数，已经写过的先问一句，别手一滑把尺寸全清了；点回同一个模板不算换 */
  const filled =
    label !== templateLabel.value &&
    form.attrs.some((attr) => attr.label.trim() || attr.value.trim())
  const apply = () => {
    templateCode.value = code
    templateLabel.value = label
    form.attrs = toRows(template.fields.map((field) => ({ ...field, value: '' })))
  }

  if (!filled) {
    apply()
    return
  }

  uni.showModal({
    cancelText: '先不改',
    confirmText: '换模板',
    content: `换模板会清掉现在填的 ${form.attrs.length} 项参数`,
    success(result) {
      if (result.confirm) {
        apply()
      }
    },
  })
}

function onTimeConfirm(payload: { value: string | number | (string | number)[] }) {
  form.remindTime = String(payload.value)
}

/* ── 行的取值与开面板：形状表只说“这一行是什么”，落值还在这里 ── */

/** 右侧显示的文本：日期统一走 humanDate，没填就交回 placeholder 画灰字 */
function pickText(row: ShapeRow): string {
  switch (row.open) {
    case 'place': {
      return form.place
    }
    case 'lastAt': {
      return humanDate(form.lastAt, '')
    }
    case 'remindDate': {
      return humanDate(form.remindDate, '')
    }
    case 'deadline': {
      return humanDate(form.deadline, '')
    }
    case 'remindTime': {
      return form.remindTime
    }
    case 'period': {
      return form.quotaPeriod
    }
    case 'template': {
      return templateLabel.value
    }
    default: {
      return ''
    }
  }
}

/** 点开后弹哪个面板：日期复用同一个日期面板，其余各开各的 */
function openPick(row: ShapeRow) {
  switch (row.open) {
    case 'lastAt': {
      openDate('lastAt')
      return
    }
    case 'remindDate': {
      openDate('remindDate')
      return
    }
    case 'deadline': {
      openDate('deadline')
      return
    }
    case 'remindTime': {
      timeShow.value = true
      return
    }
    case 'period': {
      periodShow.value = true
      return
    }
    case 'template': {
      templateShow.value = true
      return
    }
    default: {
      placeShow.value = true
    }
  }
}

/** 参数区当前在编的那组：物件写 attrs，事项写 fields，增删都跟着它走 */
const attrList = computed(() => (isSupply.value ? form.attrs : form.fields))

/** 加一行自定义项 */
function addAttr() {
  attrList.value.push({ id: `attr-${attrSeed++}`, label: '', value: '' })
}

function removeAttr(index: number) {
  attrList.value.splice(index, 1)
}

const attrTitle = computed(() => {
  if (!isSupply.value) {
    return '自定义字段'
  }
  return formKey.value === 'archive' ? '参数项' : '补充参数'
})

const attrHint = computed(() => {
  if (!isSupply.value) {
    return '不够用就自己加，如 距离 5'
  }
  return formKey.value === 'archive' ? '至少填一项，如 尺寸、型号' : '可选，如 品牌、型号'
})

/* ── 粘贴填充：解析规则在 utils/parse/attr-paste.ts，这里只管弹面板和把结果塞进表单 ── */

/* 这两个是这页的文案，不是通用能力，别塞进 utils */
const PASTE_SAMPLE = '尺码：M\n颜色：黑色'
const PASTE_PROMPT =
  '这是商品尺码表/参数图，只取【填你的尺码】那一行，按「名称：值」每行一项输出，不要表头、不要其它行、不要解释。'

const pasted = ref(false)
const pasteShow = ref(false)
const pasteText = ref('')

/** 面板里实时报数：贴进来就能看到会拆出几项，不必先填再排查 */
const pastePreview = computed(() => parseAttrs(pasteText.value).rows.length)

/** 点「粘贴参数」只弹面板，不读剪贴板：读来的多半是用户上次复制的别的东西 */
function openPaste() {
  pasteShow.value = true
}

/** 复制提示词：不弹自己的 toast，系统复制提示已经够了，只把按钮文字换一下 */
function copyPrompt() {
  uni.setClipboardData({
    data: PASTE_PROMPT,
    success: () => {
      pasted.value = true
      setTimeout(() => {
        pasted.value = false
      }, 1600)
    },
    fail: () => {
      toast.error('复制失败，长按上面文字手动复制')
    },
  })
}

/** 把粘贴文本填进参数行：没认出任何一行就返回 false，让面板留着内容给用户改 */
function fillFromPasted(text: string): boolean {
  const parsed = parseAttrs(text)
  if (!parsed.rows.length) {
    return false
  }
  const { added, updated } = mergeAttrs(attrList.value, parsed, (pair) => ({
    ...pair,
    id: `attr-${attrSeed++}`,
  }))
  /* 填完把没动过的空行收掉，别留一串空框 */
  const kept = attrList.value.filter((row) => row.label.trim() || row.value.trim())
  attrList.value.splice(0, attrList.value.length, ...kept)

  const parts = [`已填 ${added} 项`]
  if (updated) {
    parts.push(`更新 ${updated} 项`)
  }
  if (parsed.missed.length) {
    parts.push(`${parsed.missed.length} 行没看出值，请手动补`)
  }
  toast.success(parts.join('，'))
  return true
}

function confirmPaste() {
  if (fillFromPasted(pasteText.value)) {
    /* 填完清空，下次打开不会又看到一堆已经用过的文本 */
    pasteText.value = ''
    pasteShow.value = false
    return
  }
  toast.warning('没看出「名称：值」，每行写成 名称：值 再试')
}

/* ── 封面图：选图即上传，地址随表单一起提交 ───────── */

const uploading = ref(false)

async function pickCover() {
  if (uploading.value) {
    return
  }
  const chosen = await new Promise<string>((resolve) => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      success: (result) => {
        const [path] = result.tempFilePaths ?? []
        resolve(path ? String(path) : '')
      },
      fail: () => resolve(''),
    })
  })
  if (!chosen) {
    return
  }

  uploading.value = true
  try {
    form.cover = await uploadImage(chosen)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '图片上传失败，请重试')
  } finally {
    uploading.value = false
  }
}

function clearCover() {
  form.cover = ''
}

function previewCover() {
  if (!form.cover) {
    return
  }
  uni.previewImage({ urls: [form.cover] })
}

/* ── 保存：校验一次，再按三种去向分头写 ───────── */

const saving = ref(false)

/** 三种去向共用的那几项：空串统一当没填，别把空值发给后端 */
function commonPayload() {
  return {
    categoryCode: form.categoryCode || undefined,
    cover: form.cover || undefined,
    note: form.note.trim() || undefined,
    title: form.title.trim(),
  }
}

async function save() {
  if (saving.value) {
    return
  }
  const validation = await formRef.value?.validate()
  if (!validation?.valid) {
    return
  }

  saving.value = true
  try {
    if (formKey.value === 'archive') {
      await saveArchive()
      return
    }
    if (isSupply.value) {
      await saveSupply()
      return
    }
    await saveTask()
  } finally {
    saving.value = false
  }
}

/** 档案只存参数，存完去物件详情 */
async function saveArchive() {
  const payload = {
    ...commonPayload(),
    attrs: rowsToPayload(form.attrs),
    placeCode: form.placeCode || undefined,
  }
  const archive = editingArchiveId.value
    ? await updateProfileArchive(editingArchiveId.value, payload)
    : await createProfileArchive(payload)

  archives.upsert(archive)
  toast.success(editingArchiveId.value ? '已保存' : '已添加')
  setTimeout(() => {
    uni.redirectTo({ url: `/packageMine/pages/profile/thing/detail?id=${archive.id}` })
  }, 320)
}

/** 更换与消耗：同一张物件接口，靠 form 区分 */
async function saveSupply() {
  const supply = await createSupply({
    ...commonPayload(),
    attrs: rowsToPayload(form.attrs),
    category: joinCategory(form.categoryRoot, form.categoryLeaf) || undefined,
    channel: form.channel.trim() || undefined,
    daysPerUnit: Number(form.daysPerUnit) || 1,
    form: supplyForm.value,
    lastAt: form.lastAt || undefined,
    place: form.place || undefined,
    placeCode: form.placeCode || undefined,
    price: priceOf(form.price),
    replaceDays: Number(form.replaceDays) || 1,
    spec: form.spec.trim() || undefined,
    stock: Number(form.stock) || 0,
  })

  today.upsertSupply(supply)
  toast.success('已添加')
  setTimeout(() => {
    uni.redirectTo({ url: `/packageRecord/pages/supply/detail?id=${supply.id}` })
  }, 320)
}

/** 事项五类：同一份 draft，只有 type 和各自那一两个字段在变 */
async function saveTask() {
  const draft = {
    ...commonPayload(),
    category: joinCategory(form.categoryRoot, form.categoryLeaf) || undefined,
    cycleDays: Number(form.cycleDays) || 1,
    deadline: form.deadline || undefined,
    fields: rowsToPayload(form.fields),
    quotaPeriod: form.quotaPeriod,
    quotaTarget: Number(form.quotaTarget) || 1,
    remindDate: form.remindDate || undefined,
    remindTime: form.remindTime.trim() || undefined,
    totalTarget: Number(form.totalTarget) || 1,
    totalUnit: form.totalUnit.trim() || undefined,
    type: taskType.value,
  }
  const task = editingTaskId.value
    ? await updateTask({ id: editingTaskId.value, draft })
    : await createTask(draft)

  today.upsertTask(task)
  toast.success(editingTaskId.value ? '已保存' : '已添加')
  setTimeout(() => {
    uni.redirectTo({ url: `/packageRecord/pages/task/detail?id=${task.id}` })
  }, 320)
}

/** 金额：填了才提交，赠品写 0 也算填过 */
function priceOf(raw: string): number | undefined {
  const price = Number.parseFloat(raw)
  return Number.isFinite(price) && price >= 0 ? price : undefined
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 20rpx 32rpx calc(200rpx + env(safe-area-inset-bottom));
}

:deep(.form-card) {
  border-radius: 8px;
  overflow: hidden;
}

/* 封面图：一个方块解决上传、预览、删除，不额外占一行说明；跟随左对齐 */
.cover {
  display: flex;
  justify-content: flex-start;
}

.cover-box {
  position: relative;
  width: 112rpx;
  height: 112rpx;
  border-radius: 8rpx;
  overflow: hidden;
}

.cover-img {
  width: 100%;
  height: 100%;
}

.cover-add {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  align-items: center;
  justify-content: center;
  border: 1px dashed $tempo-line;
  color: $tempo-ink3;
}

.cover-tip {
  font-size: 20rpx;
}

.cover-del {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32rpx;
  height: 32rpx;
  border-bottom-left-radius: 8rpx;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
}

/* 参数区：组头 + 浅底小块行 + 同宽虚线添加块，和上面的表格行分开 */
.attrs {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16rpx;
  width: 100%;
  min-width: 0;
  text-align: left;
}

.attrs-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.attrs-head-left {
  display: flex;
  align-items: center;
  gap: 8rpx;
  min-width: 0;
}

/* 说明用 wd-popover 气泡：点问号弹出，点别处自己收 */
.attrs-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  color: $tempo-ink3;
}

.attrs-title {
  color: $tempo-ink;
  font-size: 32rpx;
  line-height: 1.4;
}

.attrs-count {
  flex-shrink: 0;
  color: $tempo-ink3;
  font-size: 22rpx;
}

/* 两格输入默认自带 12px 内边距和白底，会把浅底块切成两截；改成透明、零内边距才是一整块 */
.attr-box {
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  height: 88rpx;
  padding: 0 8rpx 0 24rpx;
  border-radius: 12rpx;
  background: $tempo-fill;

  --wot-input-bg: transparent;
  --wot-input-padding: 0;

  :deep(.wd-input) {
    padding: 0;
    background: transparent;
  }
}

.attr-split {
  flex: none;
  width: 1px;
  height: 32rpx;
  margin: 0 20rpx;
  background: $tempo-line2;
}

.attr-key,
.attr-value {
  min-width: 0;
  padding: 0;
  background: transparent;
}

.attr-key {
  flex: 4;
}

.attr-value {
  flex: 5;
}

.attr-del {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 60rpx;
  height: 60rpx;
  margin-left: 4rpx;
  color: $tempo-ink3;
}

/* 手机 2x/3x 屏上 1rpx 近乎消失，虚线按钮按 px 给 */
.attr-actions {
  display: flex;
  gap: 16rpx;
  width: 100%;
}

.attr-add {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  height: 84rpx;
  border: 1px dashed $tempo-line2;
  border-radius: 12rpx;
}

/* 粘贴入口和添加同款，只是窄一点，让主次一眼分开 */
.attr-paste {
  flex: none;
  width: 200rpx;
}

.attr-add-text {
  color: $tempo-ink3;
  font-size: 26rpx;
}

.unit {
  margin-left: 4rpx;
  color: $tempo-ink3;
  font-size: 26rpx;
}

/* 粘贴面板：和切换空间同一种底部弹层，说明在上、输入在下、按钮收尾 */
.paste {
  padding: 40rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

.paste-title {
  display: block;
  color: $tempo-ink;
  font-size: 34rpx;
  font-weight: 600;
  line-height: 1.4;
}

.paste-tip {
  display: block;
  margin-top: 8rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.6;
}

/* 给 AI 的那句话：浅底小卡，右侧复制，长按也能选 */
.paste-prompt {
  display: flex;
  align-items: flex-start;
  margin-top: 16rpx;
  padding: 20rpx 24rpx;
  border-radius: 12rpx;
  background: $tempo-fill;
}

.paste-prompt-text {
  flex: 1;
  min-width: 0;
  color: $tempo-ink2;
  font-size: 24rpx;
  line-height: 1.6;
}

.paste-copy {
  flex: none;
  margin-left: 16rpx;
  color: $tempo-blue;
  font-size: 24rpx;
  line-height: 1.6;
}

.paste-box {
  margin-top: 20rpx;
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}

.paste-actions {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-top: 28rpx;
}

.paste-preview {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.6;
}

.note {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4rpx;
  min-width: 0;
}

.note-label {
  color: $tempo-ink3;
  font-size: 24rpx;
}

.submit {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 10;
  padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1px solid $tempo-line;
  background: $tempo-panel;
}
</style>
