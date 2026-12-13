<template>
  <view class="page">
    <view class="body-inner">
      <wd-form
        ref="formRef"
        :model="form"
        :schema="formSchema"
        value-align="right"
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
            align-right
          />
        </wd-form-item>

        <wd-form-item
          title="类别"
          is-link
          :value="categoryText"
          placeholder="选择"
          @click="categoryShow = true"
        />

        <wd-form-item
          v-if="isThing"
          title="位置"
          is-link
          :value="form.place"
          placeholder="不填也行"
          @click="placeShow = true"
        />

        <!-- 二、怎么记：形态由入口页定死，这里只问这一种要的字段 -->
        <!-- 更换：多久换一次 -->
        <template v-if="isReplace">
          <wd-form-item prop="replaceDays" title="更换周期">
            <wd-input
              v-model="form.replaceDays"
              custom-class="form-input"
              type="digit"
              :maxlength="5"
              align-right
            >
              <template #suffix>
                <text class="unit">天</text>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item
            title="上次更换"
            is-link
            :value="humanDate(form.lastAt, '')"
            placeholder="今天"
            @click="openDate('lastAt')"
          />
        </template>

        <!-- 消耗：一屏记完规格、节奏与首笔购买 -->
        <template v-if="isConsume">
          <wd-form-item title="规格">
            <wd-input
              v-model="form.spec"
              custom-class="form-input"
              :maxlength="20"
              placeholder="如 120g / 500ml"
            />
          </wd-form-item>
          <wd-form-item prop="daysPerUnit" title="单件可用">
            <wd-input
              v-model="form.daysPerUnit"
              custom-class="form-input"
              type="digit"
              :maxlength="4"
              align-right
            >
              <template #suffix>
                <text class="unit">天</text>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="另外囤货">
            <wd-input
              v-model="form.stock"
              custom-class="form-input"
              type="digit"
              :maxlength="2"
              align-right
            >
              <template #suffix>
                <text class="unit">件</text>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="购买金额">
            <wd-input
              v-model="form.price"
              custom-class="form-input"
              type="digit"
              :maxlength="8"
              placeholder="赠品填 0，不参与均价"
            />
          </wd-form-item>
          <wd-form-item title="购买渠道">
            <wd-input
              v-model="form.channel"
              custom-class="form-input"
              :maxlength="20"
              placeholder="如 京东 / 超市"
            />
          </wd-form-item>
          <wd-form-item
            title="购买日期"
            is-link
            :value="humanDate(form.lastAt, '')"
            placeholder="今天"
            @click="openDate('lastAt')"
          />
        </template>

        <!-- 事项五类，只有选中的那类展开 -->
        <wd-form-item v-if="isCycle" prop="cycleDays" title="每隔">
          <wd-input
            v-model="form.cycleDays"
            custom-class="form-input"
            type="digit"
            :maxlength="5"
            align-right
          >
            <template #suffix>
              <text class="unit">天</text>
            </template>
          </wd-input>
        </wd-form-item>

        <template v-if="isFrequency">
          <wd-form-item
            title="本轮周期"
            is-link
            :value="form.quotaPeriod"
            @click="periodShow = true"
          />
          <wd-form-item prop="quotaTarget" title="目标次数">
            <wd-input
              v-model="form.quotaTarget"
              custom-class="form-input"
              type="digit"
              :maxlength="3"
              align-right
            >
              <template #suffix>
                <text class="unit">次</text>
              </template>
            </wd-input>
          </wd-form-item>
        </template>

        <template v-if="isTotal">
          <wd-form-item prop="totalTarget" title="目标值">
            <wd-input
              v-model="form.totalTarget"
              custom-class="form-input"
              type="digit"
              :maxlength="6"
            />
          </wd-form-item>
          <wd-form-item title="单位">
            <wd-input
              v-model="form.totalUnit"
              custom-class="form-input"
              :maxlength="6"
              placeholder="次 / 本 / km"
            />
          </wd-form-item>
        </template>

        <template v-if="isRemind">
          <wd-form-item
            title="提醒日期"
            is-link
            :value="humanDate(form.remindDate, '')"
            placeholder="今天"
            @click="openDate('remindDate')"
          />
          <wd-form-item
            title="提醒时刻"
            is-link
            :value="form.remindTime"
            @click="timeShow = true"
          />
        </template>

        <wd-form-item
          v-if="isOnce"
          title="截止日期"
          is-link
          :value="humanDate(form.deadline, '')"
          placeholder="不设期限"
          @click="openDate('deadline')"
        />

        <!-- 三、附加：不折叠，字段就排下去，省掉一层「点开才看得见」 -->
        <wd-form-item
          v-if="isArchive"
          title="参数模板"
          is-link
          :value="templateLabel === '未选' ? '' : templateLabel"
          placeholder="点这里按模板填"
          @click="templateShow = true"
        />

        <wd-form-item :title="attrTitle" :value="attrHint" />

        <wd-form-item
          v-for="(row, index) in isThing ? form.attrs : form.fields"
          :key="index"
          :title-width="0"
        >
          <view class="attr">
            <wd-input
              v-model="row.label"
              custom-class="attr-key"
              :placeholder="isThing ? '如 尺寸' : '如 距离'"
            />
            <wd-input v-model="row.value" custom-class="attr-value" placeholder="填值" />
            <view class="attr-del" @click="removeAttr(isThing ? 'attrs' : 'fields', index)">
              <wd-icon name="delete" size="32rpx" />
            </view>
          </view>
        </wd-form-item>

        <wd-form-item :title-width="0">
          <wd-button
            size="small"
            variant="text"
            custom-class="attr-add"
            @click="addAttr(isThing ? 'attrs' : 'fields')"
          >
            + 加一条
          </wd-button>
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

import { ATTR_TEMPLATES, CATEGORY_TREE, joinCategory, PLACES } from '@/config/dict'
import { useTodayStore } from '@/stores/today'
import type { ItemField, ItemType, ThingForm } from '@/types/item'

const toast = useToast('item-create')
const today = useTodayStore()

const FORM_LABELS = ['档案', '更换', '消耗']
const TYPE_LABELS = ['周期', '频次', '累计', '提醒', '单次']
const PERIODS = ['今天', '本周', '本月']

/** 名称占位给例子：八个形态各举两样，比一句说明更省地方 */
const TITLE_SAMPLES: Record<string, string> = {
  archive: '主卫毛巾、牛仔裤',
  consume: '洗面奶、洗衣液',
  cycle: '换床单、浇花',
  frequency: '跑步、练琴',
  once: '交材料、续签合同',
  remind: '体检、缴电费',
  replace: '净水器滤芯、牙刷头',
  total: '读完这本书',
}

const NOTE_HINTS: Record<string, string> = {
  archive: '收在哪、有什么讲究，写一句就够',
  consume: '收在哪、一次用多少，写一句就够',
  replace: '收在哪、多久换一次，写一句就够',
}

const FORM_BY_LABEL: Record<string, ThingForm> = {
  档案: 'archive',
  更换: 'replace',
  消耗: 'consume',
}
const TYPE_BY_LABEL: Record<string, ItemType> = {
  周期: 'cycle',
  频次: 'frequency',
  累计: 'total',
  提醒: 'remind',
  单次: 'once',
}

const LABEL_BY_FORM: Record<ThingForm, string> = {
  archive: '档案',
  consume: '消耗',
  replace: '更换',
}
const LABEL_BY_TYPE: Record<ItemType, string> = {
  cycle: '周期',
  frequency: '频次',
  once: '单次',
  remind: '提醒',
  total: '累计',
}

/** 入口页把类型选好再进来，本页只负责填表单 */
const kind = ref<'item' | 'thing'>('thing')
const formLabel = ref(FORM_LABELS[1])
const typeLabel = ref(TYPE_LABELS[0])

const isThing = computed(() => kind.value === 'thing')

/** 入口页把形态 / 类型带在 query 上，这里只负责落到本地状态 */
onLoad((query) => {
  const nextKind = query?.kind === 'item' ? 'item' : 'thing'
  kind.value = nextKind

  if (nextKind === 'thing') {
    const form = query?.form as ThingForm | undefined
    if (form && LABEL_BY_FORM[form]) {
      formLabel.value = LABEL_BY_FORM[form]
    }
  } else {
    const type = query?.type as ItemType | undefined
    if (type && LABEL_BY_TYPE[type]) {
      typeLabel.value = LABEL_BY_TYPE[type]
    }
  }

  // 刚 setup 时 kind 还是默认值，标题要等 onLoad 把状态落下来再报一次
  syncTitle()
})

const thingForm = computed<ThingForm>(() => FORM_BY_LABEL[formLabel.value] ?? 'replace')
const itemType = computed<ItemType>(() => TYPE_BY_LABEL[typeLabel.value] ?? 'cycle')

const isArchive = computed(() => isThing.value && thingForm.value === 'archive')
const isReplace = computed(() => isThing.value && thingForm.value === 'replace')
const isConsume = computed(() => isThing.value && thingForm.value === 'consume')

const isCycle = computed(() => !isThing.value && itemType.value === 'cycle')
const isFrequency = computed(() => !isThing.value && itemType.value === 'frequency')
const isTotal = computed(() => !isThing.value && itemType.value === 'total')
const isRemind = computed(() => !isThing.value && itemType.value === 'remind')
const isOnce = computed(() => !isThing.value && itemType.value === 'once')

/** 当前形态或类型，作为查表键：物件看形态，事项看类型 */
const formKey = computed(() => (isThing.value ? thingForm.value : itemType.value))

const titlePlaceholder = computed(() => `例如 ${TITLE_SAMPLES[formKey.value] ?? ''}`)
const notePlaceholder = computed(() =>
  isThing.value
    ? (NOTE_HINTS[formKey.value] ?? '收在哪、注意什么，写一句就够')
    : '为什么要做、做到什么算完，写一句就够',
)

/** 一级 + 二级合成一行显示，点开是级联两列 */
const categoryText = computed(() => {
  if (!form.categoryRoot) {
    return '选择'
  }
  return form.categoryLeaf ? `${form.categoryRoot} › ${form.categoryLeaf}` : form.categoryRoot
})

const form = reactive({
  attrs: [] as ItemField[],
  categoryLeaf: '',
  categoryRoot: '',
  channel: '',
  /* 数字一律存字符串，wd-input 只认字符串；落库前在 save 里转 Number */
  cycleDays: '7',
  daysPerUnit: '30',
  deadline: '',
  /** 事项的自定义字段，与物件的 attrs 分开存，切的形态不同互不干扰 */
  fields: [] as ItemField[],
  lastAt: '',
  note: '',
  place: '',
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

const templateLabel = ref('未选')

/** 标题跟着形态走：进来就是「新增 · 消耗」，返回箭头回入口页换个记法 */
function syncTitle() {
  uni.setNavigationBarTitle({
    title: `新增 · ${isThing.value ? formLabel.value : typeLabel.value}`,
  })
}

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
    if (isReplace.value && Number(model.replaceDays) < 1) {
      issues.push({ message: '至少 1 天', path: ['replaceDays'] })
    }
    if (isConsume.value && Number(model.daysPerUnit) < 1) {
      issues.push({ message: '至少 1 天', path: ['daysPerUnit'] })
    }
    if (isCycle.value && Number(model.cycleDays) < 1) {
      issues.push({ message: '至少 1 天', path: ['cycleDays'] })
    }
    if (isFrequency.value && Number(model.quotaTarget) < 1) {
      issues.push({ message: '至少 1 次', path: ['quotaTarget'] })
    }
    if (isTotal.value && Number(model.totalTarget) < 1) {
      issues.push({ message: '至少 1', path: ['totalTarget'] })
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
  return isConsume.value ? '购买日期' : '上次更换'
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

function isoOf(timestamp: number): string {
  const date = new Date(timestamp)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function humanDate(iso: string, fallback: string): string {
  if (!iso) {
    return fallback
  }
  const [year, month, day] = iso.split('-').map(Number)
  /* 跨年才写年份，今年的日期写「12月13日」最短也最好认 */
  return year === new Date().getFullYear() ? `${month}月${day}日` : `${year}年${month}月${day}日`
}

function openDate(target: 'deadline' | 'lastAt' | 'remindDate') {
  const current = form[target]
  picker.target = target
  picker.value = current ? new Date(current).getTime() : Date.now()
  picker.show = true
}

function onDateConfirm() {
  const { target } = picker
  if (target === 'deadline' || target === 'lastAt' || target === 'remindDate') {
    form[target] = isoOf(picker.value)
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
const placeColumns = computed(() => [{ label: '不填', value: '' }, ...toColumns(PLACES)])
const periodColumns = computed(() => toColumns(PERIODS))
/** 滚轮的 modelValue 是数组（按列给值），单列就包一层 */
const periodValue = computed(() => [form.quotaPeriod])
const placeValue = computed(() => [form.place])
const templateValue = computed(() => (templateLabel.value === '未选' ? [] : [templateLabel.value]))
const templateColumns = computed(() => toColumns(ATTR_TEMPLATES.map((template) => template.label)))

/**
 * 类别两级，wd-cascader 一屏两列点完，不用先弹一级再等二级。
 * value 用下标拼：一级「证件」和它下面的二级「证件」同名，直接用文字会撞值，回显就落错叶子。
 */
const categoryOptions = CATEGORY_TREE.map((node, index) => ({
  children: node.children.map((leaf, leafIndex) => ({
    text: leaf,
    value: `${index}-${leafIndex}`,
  })),
  text: node.label,
  value: `${index}`,
}))

/** 记住选中的叶子值，下次打开直接停在上次那一列；文字从 confirm 的 selectedOptions 里取 */
const categoryValue = ref<string | number>('')

function onCategoryConfirm(payload: {
  value: string | number
  selectedOptions: { text?: string }[]
}) {
  const { selectedOptions } = payload
  form.categoryRoot = selectedOptions[0]?.text ?? ''
  form.categoryLeaf =
    selectedOptions.length > 1 ? (selectedOptions[selectedOptions.length - 1]?.text ?? '') : ''
}

function onPlaceConfirm(payload: { value: (string | number)[] }) {
  form.place = String(payload.value?.[0] ?? '')
}

function onPeriodConfirm(payload: { value: (string | number)[] }) {
  form.quotaPeriod = String(payload.value?.[0] ?? '本周')
}

function onTemplateConfirm(payload: { value: (string | number)[] }) {
  const label = String(payload.value?.[0] ?? '')
  const template = ATTR_TEMPLATES.find((row) => row.label === label)
  if (!template) {
    return
  }

  /* 换模板等于重填参数，已经写过的先问一句，别手一滑把尺寸全清了；点回同一个模板不算换 */
  const filled =
    label !== templateLabel.value &&
    form.attrs.some((attr) => attr.label.trim() || attr.value.trim())
  const apply = () => {
    templateLabel.value = label
    form.attrs = template.fields.map((field) => ({ label: field, value: '' }))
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

/** 加一行自定义项：物件写 attrs，事项写 fields，同一套增删 */
function addAttr(key: 'attrs' | 'fields') {
  form[key].push({ label: '', value: '' })
}

function removeAttr(key: 'attrs' | 'fields', index: number) {
  form[key].splice(index, 1)
}

const attrTitle = computed(() => {
  if (!isThing.value) {
    return '自定义字段'
  }
  return isArchive.value ? '参数项' : '补充参数'
})

const attrHint = computed(() => {
  if (!isThing.value) {
    return '不够用就自己加，如 距离 5'
  }
  return isArchive.value ? '至少填一项，如 尺寸、型号' : '可选，如 品牌、型号'
})

/* ── 保存 ─────────────────────────────────────── */

const saving = ref(false)

async function save() {
  if (saving.value) {
    return
  }
  const validation = await formRef.value?.validate()
  if (!validation?.valid) {
    return
  }
  /* 参数块是自绘的多行输入，没有 form-item 承接，红字没处画，这一项只能提示 */
  if (isArchive.value && !form.attrs.some((attr) => attr.value.trim())) {
    toast.error('档案至少填一项参数')
    return
  }

  saving.value = true
  const category = joinCategory(form.categoryRoot, form.categoryLeaf) || undefined
  const price = Number.parseFloat(form.price)

  try {
    if (isThing.value) {
      const attrs = form.attrs
        .filter((attr) => attr.label.trim() || attr.value.trim())
        .map((attr) => ({ label: attr.label.trim(), value: attr.value.trim() }))

      const thing = today.addThing({
        attrs,
        category,
        channel: form.channel.trim() || undefined,
        daysPerUnit: Number(form.daysPerUnit) || 1,
        form: thingForm.value,
        lastAt: form.lastAt || undefined,
        note: form.note.trim() || undefined,
        place: form.place || undefined,
        price: Number.isFinite(price) && price > 0 ? price : undefined,
        replaceDays: Number(form.replaceDays) || 1,
        spec: form.spec.trim() || undefined,
        stock: Number(form.stock) || 0,
        title: form.title.trim(),
      })

      toast.success('已添加')
      setTimeout(() => {
        uni.redirectTo({ url: `/packageRecord/pages/thing/detail?id=${thing.id}` })
      }, 320)
      return
    }

    const item = today.addItem({
      category,
      cycleDays: Number(form.cycleDays) || 1,
      deadline: form.deadline || undefined,
      fields: form.fields
        .filter((field) => field.label.trim() || field.value.trim())
        .map((field) => ({ label: field.label.trim(), value: field.value.trim() })),
      note: form.note.trim() || undefined,
      quotaPeriod: form.quotaPeriod,
      quotaTarget: Number(form.quotaTarget) || 1,
      remindDate: form.remindDate || undefined,
      remindTime: form.remindTime.trim() || undefined,
      title: form.title.trim(),
      totalTarget: Number(form.totalTarget) || 1,
      totalUnit: form.totalUnit.trim() || undefined,
      type: itemType.value,
    })

    toast.success('已添加')
    setTimeout(() => {
      uni.redirectTo({ url: `/packageRecord/pages/item/detail?id=${item.id}` })
    }, 320)
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 20rpx 32rpx calc(200rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;
}

:deep(.form-card) {
  border-radius: 8px;
  overflow: hidden;
}

/* 参数行是唯一要自己排的行：两格输入 + 一个删除，外加数字后面的单位 */
.attr {
  display: flex;
  flex: 1;
  gap: 16rpx;
  align-items: center;
  min-width: 0;
}

.attr-key,
.attr-value {
  flex: 1;
  min-width: 0;
}

.attr-del {
  flex: none;
  color: $tempo-ink3;
}

.unit {
  margin-left: 4rpx;
  color: $tempo-ink3;
  font-size: 26rpx;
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
