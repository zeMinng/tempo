<template>
  <view class="page">
    <!-- 起手先选要记什么：两张大卡比两条分段器好懂，也不用先理解八个概念 -->
    <view v-if="!kindChosen" class="kind-pick">
      <text class="kind-lede">要记什么？</text>

      <view class="kind-item" @click="chooseKind('管物件')">
        <wd-card custom-class="kind-card" custom-style="margin: 0">
          <view class="kind-head">
            <text class="kind-title">记一个东西</text>
            <wd-tag variant="light">物件</wd-tag>
          </view>
          <text class="kind-desc">毛巾、滤芯、洗面奶 —— 会到期，会用完</text>
        </wd-card>
      </view>

      <view class="kind-item" @click="chooseKind('记事情')">
        <wd-card custom-class="kind-card" custom-style="margin: 0">
          <view class="kind-head">
            <text class="kind-title">记一件事情</text>
            <wd-tag variant="light">事项</wd-tag>
          </view>
          <text class="kind-desc">浇花、体检、跑步 —— 有自己的节奏</text>
        </wd-card>
      </view>

      <text class="kind-foot">选完之后，只会问你用得上的字段</text>
    </view>

    <template v-else>
      <view class="topbar">
        <text class="topbar-text">{{ isThing ? '记一个东西' : '记一件事情' }}</text>
        <wd-button size="mini" variant="plain" custom-class="topbar-swap" @click="backToKind">
          换
        </wd-button>
      </view>

      <scroll-view class="body" scroll-y>
        <view class="body-inner">
          <wd-form
            ref="formRef"
            :model="form"
            :schema="formSchema"
            error-type="message"
            size="large"
            border
            center
          >
            <!-- 一、是什么：所有形态都躲不开的几项 -->
            <wd-card custom-class="block" custom-style="margin: 0" title="是什么">
              <wd-form-item prop="title" title="名称" required>
                <wd-input
                  v-model="form.title"
                  custom-class="form-input"
                  :maxlength="40"
                  clearable
                  :placeholder="titlePlaceholder"
                />
              </wd-form-item>

              <wd-form-item title="类别">
                <view class="pick" :class="{ 'is-empty': !form.categoryRoot }" @click="pickRoot">
                  {{ categoryText }}
                </view>
              </wd-form-item>

              <wd-form-item v-if="isThing" title="位置">
                <view class="pick" :class="{ 'is-empty': !form.place }" @click="pickPlace">
                  {{ form.place || '不填也行' }}
                </view>
              </wd-form-item>
            </wd-card>

            <!-- 二、怎么记：形态决定这里问什么，切换只动这一块 -->
            <wd-card custom-class="block" custom-style="margin: 24rpx 0 0" title="怎么记">
              <wd-segmented
                v-model:value="subLabel"
                custom-class="seg"
                :options="subOptions"
                vibrate-short
              />
              <text class="hint">{{ formHint }}</text>

              <!-- 更换：多久换一次 -->
              <template v-if="isReplace">
                <wd-form-item prop="replaceDays" title="更换周期">
                  <view class="num">
                    <wd-input
                      v-model="form.replaceDays"
                      custom-class="form-input num-input"
                      type="digit"
                      :maxlength="5"
                    />
                    <text class="unit">天</text>
                  </view>
                </wd-form-item>
                <wd-form-item title="上次更换">
                  <view class="pick" @click="openDate('lastAt')">{{
                    humanDate(form.lastAt, '今天')
                  }}</view>
                </wd-form-item>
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
                  <view class="num">
                    <wd-input
                      v-model="form.daysPerUnit"
                      custom-class="form-input num-input"
                      type="digit"
                      :maxlength="4"
                    />
                    <text class="unit">天</text>
                  </view>
                </wd-form-item>
                <wd-form-item title="另外囤货">
                  <view class="num">
                    <wd-input
                      v-model="form.stock"
                      custom-class="form-input num-input"
                      type="digit"
                      :maxlength="2"
                    />
                    <text class="unit">件</text>
                  </view>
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
                <wd-form-item title="购买日期">
                  <view class="pick" @click="openDate('lastAt')">{{
                    humanDate(form.lastAt, '今天')
                  }}</view>
                </wd-form-item>
              </template>

              <!-- 事项五类，只有选中的那类展开 -->
              <wd-form-item v-if="isCycle" prop="cycleDays" title="每隔">
                <view class="num">
                  <wd-input
                    v-model="form.cycleDays"
                    custom-class="form-input num-input"
                    type="digit"
                    :maxlength="5"
                  />
                  <text class="unit">天</text>
                </view>
              </wd-form-item>

              <template v-if="isFrequency">
                <wd-form-item title="本轮周期">
                  <view class="pick" @click="pickPeriod">{{ form.quotaPeriod }}</view>
                </wd-form-item>
                <wd-form-item prop="quotaTarget" title="目标次数">
                  <view class="num">
                    <wd-input
                      v-model="form.quotaTarget"
                      custom-class="form-input num-input"
                      type="digit"
                      :maxlength="3"
                    />
                    <text class="unit">次</text>
                  </view>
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
                <wd-form-item title="提醒日期">
                  <view class="pick" @click="openDate('remindDate')">
                    {{ humanDate(form.remindDate, '今天') }}
                  </view>
                </wd-form-item>
                <wd-form-item title="提醒时刻">
                  <wd-input
                    v-model="form.remindTime"
                    custom-class="form-input"
                    :maxlength="5"
                    placeholder="09:00"
                  />
                </wd-form-item>
              </template>

              <wd-form-item v-if="isOnce" title="截止日期">
                <view class="pick" @click="openDate('deadline')">{{
                  humanDate(form.deadline, '不设期限')
                }}</view>
              </wd-form-item>
            </wd-card>

            <!-- 三、附加：折叠交给 wd-collapse；档案的参数是必填，所以不许收 -->
            <wd-collapse v-model="moreNames" custom-class="block" custom-style="margin: 24rpx 0 0">
              <wd-collapse-item :title="moreTitle" name="more" :border="false" :disabled="isArchive">
                <wd-form-item v-if="isArchive" title="参数模板">
                  <view class="pick" @click="pickTemplate">{{
                    templateLabel === '未选' ? '点这里按模板填' : templateLabel
                  }}</view>
                </wd-form-item>

                <wd-form-item :title-width="0">
                  <view class="attr-head">
                    <text class="attr-title">{{ attrTitle }}</text>
                    <text class="attr-hint">{{ attrHint }}</text>
                  </view>
                </wd-form-item>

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
                    <wd-input
                      v-model="row.value"
                      custom-class="attr-value"
                      :placeholder="isThing ? '如 40cm' : '如 5'"
                    />
                    <wd-button
                      size="mini"
                      variant="text"
                      type="danger"
                      custom-class="attr-del"
                      @click="removeAttr(isThing ? 'attrs' : 'fields', index)"
                    >
                      删除
                    </wd-button>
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

                <wd-form-item :title-width="0">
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
              </wd-collapse-item>
            </wd-collapse>
          </wd-form>
        </view>
      </scroll-view>

      <view class="submit">
        <wd-button type="primary" size="large" block :loading="saving" @click="save">保存</wd-button>
      </view>
    </template>

    <!-- 选择交给 wd-picker：弹层与 picker-view 都是 wot-ui 自带，滚动由原生 picker 管，
         不用自己拼 popup + scroll-view，也就没有 view 滚不动的坑 -->
    <wd-picker
      v-model="rootValue"
      v-model:visible="rootShow"
      :columns="rootColumns"
      title="一级类别"
      @confirm="onRootConfirm"
    />
    <wd-picker
      v-model="leafValue"
      v-model:visible="leafShow"
      :columns="leafColumns"
      title="二级类别"
    />
    <wd-picker v-model="placeValue" v-model:visible="placeShow" :columns="placeColumns" title="位置" />
    <wd-picker
      v-model="periodValue"
      v-model:visible="periodShow"
      :columns="periodColumns"
      title="本轮周期"
    />
    <wd-picker
      v-model="templateValue"
      v-model:visible="templateShow"
      :columns="templateColumns"
      title="参数模板"
      @confirm="onTemplateConfirm"
    />

    <wd-datetime-picker
      v-model="picker.value"
      v-model:visible="picker.show"
      type="date"
      title="选择日期"
      @confirm="onDateConfirm"
      @cancel="picker.show = false"
    />

    <wd-toast selector="item-create" />
  </view>
</template>

<script setup lang="ts">
import { type FormSchema, useToast } from '@wot-ui/ui'
import { computed, reactive, ref, watch } from 'vue'

import { ATTR_TEMPLATES, CATEGORY_TREE, childrenOf, joinCategory, PLACES } from '@/config/dict'
import { useTodayStore } from '@/stores/today'
import type { ItemField, ItemType, ThingForm } from '@/types/item'

const toast = useToast('item-create')
const today = useTodayStore()

const KIND_LABELS = ['管物件', '记事情']
const FORM_LABELS = ['档案', '更换', '消耗']
const TYPE_LABELS = ['周期', '频次', '累计', '提醒', '单次']
const PERIODS = ['今天', '本周', '本月']

/**
 * 八个形态只给四个字，光看标签分不清档案和更换、周期和提醒。
 * 选到哪个就解释哪个：一句人话 + 一个例子，名称与备注的占位也随它变。
 */
const HINTS: Record<string, string> = {
  archive: '只存参数（尺寸、型号），不进首页',
  consume: '按件用完提示补货，如洗面奶、洗衣液',
  cycle: '每隔几天做一次，做完自动顺延',
  frequency: '一个周期内做够几次，如每周跑 3 次',
  once: '有截止日期，做完就离场',
  remind: '到日子提醒一次，如体检、缴电费',
  replace: '用够天数提示换新，如滤芯、毛巾',
  total: '累计到目标值，如读满 100 页',
}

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

const FORM_BY_LABEL: Record<string, ThingForm> = { 档案: 'archive', 更换: 'replace', 消耗: 'consume' }
const TYPE_BY_LABEL: Record<string, ItemType> = {
  周期: 'cycle',
  频次: 'frequency',
  累计: 'total',
  提醒: 'remind',
  单次: 'once',
}

const kindLabel = ref(KIND_LABELS[0])
const formLabel = ref(FORM_LABELS[1])
const typeLabel = ref(TYPE_LABELS[0])

/** 第一屏只问「东西还是事情」，选完才露出表单，八个概念不用一次摊开 */
const kindChosen = ref(false)

const isThing = computed(() => kindLabel.value === KIND_LABELS[0])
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

const formHint = computed(() => HINTS[formKey.value] ?? '')
const titlePlaceholder = computed(() => `例如 ${TITLE_SAMPLES[formKey.value] ?? ''}`)
const notePlaceholder = computed(() =>
  isThing.value
    ? (NOTE_HINTS[formKey.value] ?? '收在哪、注意什么，写一句就够')
    : '为什么要做、做到什么算完，写一句就够',
)

/** 分段器：物件给三形态，事项给五类型；切大类时各自记住上次选的 */
const subOptions = computed(() => (isThing.value ? FORM_LABELS : TYPE_LABELS))

const subLabel = computed({
  get: () => (isThing.value ? formLabel.value : typeLabel.value),
  set: (value: string) => {
    if (isThing.value) {
      formLabel.value = value
    } else {
      typeLabel.value = value
    }
  },
})

/** 一级 + 二级合成一行显示，点开先选一级，选完自动接二级 */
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

/** 附加区默认收起，少挡首屏；档案的参数是必填，所以档案常开且不许收 */
const moreNames = ref<string[]>([])
const moreTitle = computed(() => (isArchive.value ? '参数' : '附加'))

watch(
  isArchive,
  (archive) => {
    if (archive) {
      moreNames.value = ['more']
    }
  },
  { immediate: true },
)

function chooseKind(label: string) {
  kindLabel.value = label
  kindChosen.value = true
}

function backToKind() {
  kindChosen.value = false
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
  const parts = iso.split('-').map(Number)
  return `${parts[1]}月${parts[2]}日`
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

/* ── 单选：wd-picker 自带弹层与 picker-view，滚动由原生 picker 负责 ───────── */

type PickerValue = (string | number)[]

function toColumns(labels: string[]) {
  return labels.map((label) => ({ label, value: label }))
}

const rootShow = ref(false)
const leafShow = ref(false)
const placeShow = ref(false)
const periodShow = ref(false)
const templateShow = ref(false)

const rootColumns = computed(() => toColumns(CATEGORY_TREE.map((node) => node.label)))
const leafColumns = computed(() => toColumns(childrenOf(form.categoryRoot)))
const placeColumns = computed(() => toColumns(PLACES))
const periodColumns = computed(() => toColumns(PERIODS))
const templateColumns = computed(() => toColumns(ATTR_TEMPLATES.map((template) => template.label)))

const rootValue = computed<PickerValue>({
  get: () => (form.categoryRoot ? [form.categoryRoot] : []),
  set: (values) => {
    const next = String(values[0] ?? '')
    if (next && next !== form.categoryRoot) {
      form.categoryRoot = next
      form.categoryLeaf = ''
    }
  },
})

const leafValue = computed<PickerValue>({
  get: () => (form.categoryLeaf ? [form.categoryLeaf] : []),
  set: (values) => {
    const next = String(values[0] ?? '')
    if (next) {
      form.categoryLeaf = next
    }
  },
})

const placeValue = computed<PickerValue>({
  get: () => (form.place ? [form.place] : []),
  set: (values) => {
    const next = String(values[0] ?? '')
    if (next) {
      form.place = next
    }
  },
})

const periodValue = computed<PickerValue>({
  get: () => [form.quotaPeriod],
  set: (values) => {
    const next = String(values[0] ?? '')
    if (next) {
      form.quotaPeriod = next
    }
  },
})

const templateValue = computed<PickerValue>({
  get: () => (templateLabel.value === '未选' ? [] : [templateLabel.value]),
  set: (values) => {
    const next = String(values[0] ?? '')
    if (next) {
      templateLabel.value = next
    }
  },
})

function pickRoot() {
  rootShow.value = true
}

function pickPlace() {
  placeShow.value = true
}

function pickPeriod() {
  periodShow.value = true
}

function pickTemplate() {
  templateShow.value = true
}

/** 一级选完直接弹二级，少点一次；留出前一个弹层收起的动画时间，别让两层顶在一起 */
function onRootConfirm() {
  if (!form.categoryRoot || !leafColumns.value.length) {
    return
  }
  setTimeout(() => {
    leafShow.value = true
  }, 360)
}

function onTemplateConfirm() {
  const template = ATTR_TEMPLATES.find((row) => row.label === templateLabel.value)
  form.attrs = (template?.fields ?? []).map((label) => ({ label, value: '' }))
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
        title: form.title,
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
      title: form.title,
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
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  /* 100vh 含原生导航栏，直接用会把底部的保存按钮顶出屏幕；扣掉 window 变量才是可视高度 */
  height: calc(100vh - var(--window-top) - var(--window-bottom));
  /* 左右 48rpx 与登录表单同一条基准线，两种表单的卡片宽度才对得上 */
  padding: 0 48rpx;
  background: $tempo-bg;
}

/* ── 起手：两张大卡，底板交给 wd-card，只调间距 ── */

.kind-pick {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  padding-bottom: 10vh;
}

.kind-lede {
  margin-bottom: 20rpx;
  color: $tempo-ink2;
  font-size: 28rpx;
}

.kind-item + .kind-item {
  margin-top: 20rpx;
}

.kind-card {
  border-radius: 16rpx;
}

.kind-card :deep(.wd-card__content) {
  padding: 32rpx;
}

.kind-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.kind-title {
  color: $tempo-ink;
  font-size: 34rpx;
  font-weight: 600;
}

.kind-desc {
  display: block;
  margin-top: 12rpx;
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.5;
}

.kind-foot {
  margin-top: 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  text-align: center;
}

/* ── 表单态：顶栏 + 三段卡片 ────────────────── */

.topbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  padding-top: 20rpx;
}

.topbar-text {
  color: $tempo-ink2;
  font-size: 26rpx;
}

.body {
  flex: 1;
  min-height: 0;
  margin-top: 16rpx;
}

.body-inner {
  padding-bottom: 32rpx;
}

/* wd-card 的标题当分组名用：字号压到辅助级，内容区不要内边距，行由 form-item 出 */
.block {
  border-radius: 8px;
}

.block :deep(.wd-card__title) {
  padding: 24rpx 32rpx 0;
}

.block :deep(.wd-card__title-text) {
  color: $tempo-ink3;
  font-size: 24rpx;
  font-weight: 400;
}

.block :deep(.wd-card__content) {
  padding: 0;
}

.block :deep(.wd-collapse-item__header) {
  padding: 24rpx 32rpx;
}

.block :deep(.wd-collapse-item__title) {
  color: $tempo-ink3;
  font-size: 24rpx;
}

.block :deep(.wd-collapse-item__body) {
  padding: 0;
}

/* 档案的参数必填：面板常开且点不动，别让它被收起后看不见 */
.block :deep(.wd-collapse-item.is-disabled) {
  opacity: 1;
}

.block :deep(.wd-collapse-item.is-disabled .wd-collapse-item__arrow) {
  display: none;
}

.seg {
  margin: 12rpx 32rpx 0;
}

/* 与登录表单的 auth-input 同一处理：去掉输入框自带内边距，文字才对得齐 */
:deep(.form-input) {
  padding: 0;
}

.pick {
  flex: 1;
  color: $tempo-ink;
  font-size: 30rpx;
  line-height: 1.5;
  text-align: right;
}

.pick.is-empty {
  color: $tempo-ink3;
}

.hint {
  display: block;
  padding: 14rpx 32rpx 0;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.5;
}

.num {
  display: flex;
  flex: 1;
  gap: 12rpx;
  align-items: center;
  justify-content: flex-end;
}

.num-input {
  width: 180rpx;
  text-align: right;
}

.unit {
  color: $tempo-ink3;
  font-size: 26rpx;
}

.attr-head {
  display: flex;
  flex: 1;
  gap: 16rpx;
  align-items: baseline;
  justify-content: space-between;
}

.attr-title {
  flex-shrink: 0;
  color: $tempo-ink;
  font-size: 28rpx;
  line-height: 1.5;
}

.attr-hint {
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.5;
  text-align: right;
}

.attr {
  display: flex;
  flex: 1;
  gap: 16rpx;
  align-items: center;
}

.attr-key {
  flex: 0 0 200rpx;
  padding: 0;
}

.attr-value {
  flex: 1;
  padding: 0;
}

.attr-del {
  flex-shrink: 0;
}

.note {
  flex: 1;
  padding: 8rpx 0;
}

.note-label {
  display: block;
  margin-bottom: 12rpx;
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.4;
}

.submit {
  flex-shrink: 0;
  padding: 20rpx 0 calc(20rpx + env(safe-area-inset-bottom));
}
</style>
