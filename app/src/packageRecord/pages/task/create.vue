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

        <wd-form-item
          v-if="isSupply"
          title="位置"
          is-link
          :value="form.place"
          placeholder="请选择 不填也行"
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
import { useProfileDictionaryStore } from '@/store/modules/dict/profile'
import { useTodayStore } from '@/store/modules/today'
import { useArchiveStore } from '@/store/modules/user/archive'
import type { Field } from '@/types/field'
import { mergeAttrs, parseAttrs } from '@/utils/parse/attr-paste'
import type { SupplyForm } from '@/types/supply'
import type { TaskType } from '@/types/task'

const toast = useToast('item-create')

const today = useTodayStore()
const archives = useArchiveStore()
const profileDictionary = useProfileDictionaryStore()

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

const LABEL_BY_FORM: Record<SupplyForm, string> = {
  archive: '档案',
  consume: '消耗',
  replace: '更换',
}
const LABEL_BY_TYPE: Record<TaskType, string> = {
  cycle: '周期',
  frequency: '频次',
  once: '单次',
  remind: '提醒',
  total: '累计',
}

/** 参数行在 Field 上多带一个本地 id：删中间一行时列表才按行对齐，不用下标当 key */
type AttrRow = Field & { id: string }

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

const isArchive = computed(() => isSupply.value && supplyForm.value === 'archive')
const isReplace = computed(() => isSupply.value && supplyForm.value === 'replace')
const isConsume = computed(() => isSupply.value && supplyForm.value === 'consume')

const isCycle = computed(() => !isSupply.value && taskType.value === 'cycle')
const isFrequency = computed(() => !isSupply.value && taskType.value === 'frequency')
const isTotal = computed(() => !isSupply.value && taskType.value === 'total')
const isRemind = computed(() => !isSupply.value && taskType.value === 'remind')
const isOnce = computed(() => !isSupply.value && taskType.value === 'once')

/**
 * 标题只由这一处派生：档案单独叫「新增档案」——它不进首页、也不催提醒，
 * 其余带上是物件还是事项，回退时一眼知道刚才在填什么。
 */
const navTitle = computed(() => {
  if (isArchive.value) {
    return editingArchiveId.value ? '编辑档案' : '新增登记'
  }
  return isSupply.value
    ? `新增物件 · ${LABEL_BY_FORM[supplyForm.value]}`
    : `${editingTaskId.value ? '编辑' : '新增'}事项 · ${LABEL_BY_TYPE[taskType.value]}`
})

/** 入口页把形态 / 类型带在 query 上，这里只负责落到本地状态 */
onLoad(async (query) => {
  const nextKind = query?.kind === 'task' ? 'task' : 'supply'
  kind.value = nextKind

  if (nextKind === 'supply') {
    const form = query?.form as SupplyForm | undefined
    if (form && LABEL_BY_FORM[form]) {
      supplyForm.value = form
    }
  } else {
    const type = query?.type as TaskType | undefined
    if (type && LABEL_BY_TYPE[type]) {
      taskType.value = type
    }
  }

  if (
    !profileDictionary.categories.length ||
    !profileDictionary.places.length ||
    !profileDictionary.templates.length
  ) {
    try {
      await profileDictionary.init()
    } catch {
      toast.error('类别加载失败，请稍后重试')
    }
  }

  const id = typeof query?.id === 'string' ? query.id : ''
  if (id && nextKind === 'task') {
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
    form.categoryCode = task.categoryCode ?? ''
    const root = profileDictionary.categories.find((node) => node.code === form.categoryCode)
    const parent = profileDictionary.categories.find((node) =>
      node.children.some((leaf) => leaf.code === form.categoryCode),
    )
    form.categoryRoot = root?.label ?? parent?.label ?? ''
    form.categoryLeaf =
      parent?.children.find((leaf) => leaf.code === form.categoryCode)?.label ?? ''
    categoryValue.value = form.categoryCode
  }
  if (id && nextKind === 'supply' && supplyForm.value === 'archive') {
    const archive = await getProfileArchive(id)
    archives.upsert(archive)
    editingArchiveId.value = String(archive.id)
    form.title = archive.title
    form.categoryCode = archive.categoryCode ?? ''
    form.placeCode = archive.placeCode ?? ''
    form.place = archive.place ?? ''
    form.note = archive.note ?? ''
    form.cover = archive.cover ?? ''
    form.attrs = toRows(archive.attrs)
    const root = profileDictionary.categories.find((node) => node.code === form.categoryCode)
    const leafParent = profileDictionary.categories.find((node) =>
      node.children.some((leaf) => leaf.code === form.categoryCode),
    )
    const savedPath = archive.category?.split('›').map((part) => part.trim()) ?? []
    form.categoryRoot = root?.label ?? leafParent?.label ?? savedPath[0] ?? ''
    const leaf = leafParent?.children.find((node) => node.code === form.categoryCode)
    form.categoryLeaf = leaf?.label ?? savedPath[1] ?? ''
    categoryValue.value = form.categoryCode
  }

  // 新建档案先垫一行：参数项是必填，只放一个虚线按钮没人知道要点它
  if (isArchive.value && !form.attrs.length) {
    addAttr()
  }

  // 状态落定后再报标题：setup 阶段报的那次会被 onLoad 覆盖，白闪一下
  uni.setNavigationBarTitle({ title: navTitle.value })
})

/** 当前形态或类型，作为查表键：物件看形态，事项看类型 */
const formKey = computed(() => (isSupply.value ? supplyForm.value : taskType.value))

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

const form = reactive({
  attrs: [] as AttrRow[],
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
  fields: [] as AttrRow[],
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

const templateLabel = ref('未选')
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
    if (isOnce.value && !model.deadline) {
      issues.push({ message: '请选择截止日期', path: ['deadline'] })
    }
    if (isFrequency.value && Number(model.quotaTarget) > 100) {
      issues.push({ message: '每轮最多 100 次', path: ['quotaTarget'] })
    }
    if (isTotal.value && Number(model.totalTarget) < 1) {
      issues.push({ message: '至少 1', path: ['totalTarget'] })
    }
    /* 参数块是自绘多行输入，红字统一挂在这一项上；写了一半的行先报，档案再报缺项 */
    const rows: AttrRow[] = (isSupply.value ? model.attrs : model.fields) ?? []
    const filled = rows.filter((row) => row.label.trim() || row.value.trim())
    if (halfFilled(filled).length) {
      issues.push({ message: '参数名和值都要填', path: ['attrs'] })
    } else if (isArchive.value && !filled.length) {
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
  const label = template.label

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
  return isArchive.value ? '参数项' : '补充参数'
})

const attrHint = computed(() => {
  if (!isSupply.value) {
    return '不够用就自己加，如 距离 5'
  }
  return isArchive.value ? '至少填一项，如 尺寸、型号' : '可选，如 品牌、型号'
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

  saving.value = true
  const category = joinCategory(form.categoryRoot, form.categoryLeaf) || undefined
  const price = Number.parseFloat(form.price)

  try {
    if (isArchive.value) {
      const payload = {
        attrs: rowsToPayload(form.attrs),
        categoryCode: form.categoryCode || undefined,
        cover: form.cover || undefined,
        note: form.note.trim() || undefined,
        placeCode: form.placeCode || undefined,
        title: form.title.trim(),
      }
      const archive = editingArchiveId.value
        ? await updateProfileArchive(editingArchiveId.value, payload)
        : await createProfileArchive(payload)
      archives.upsert(archive)
      toast.success(editingArchiveId.value ? '已保存' : '已添加')
      setTimeout(() => {
        uni.redirectTo({ url: `/packageMine/pages/profile/thing/detail?id=${archive.id}` })
      }, 320)
      return
    }

    if (isSupply.value) {
      const attrs = rowsToPayload(form.attrs)

      const supply = await createSupply({
        attrs,
        category,
        categoryCode: form.categoryCode || undefined,
        channel: form.channel.trim() || undefined,
        cover: form.cover || undefined,
        daysPerUnit: Number(form.daysPerUnit) || 1,
        form: supplyForm.value,
        lastAt: form.lastAt || undefined,
        note: form.note.trim() || undefined,
        place: form.place || undefined,
        placeCode: form.placeCode || undefined,
        price: Number.isFinite(price) && price >= 0 ? price : undefined,
        replaceDays: Number(form.replaceDays) || 1,
        spec: form.spec.trim() || undefined,
        stock: Number(form.stock) || 0,
        title: form.title.trim(),
      })

      today.upsertSupply(supply)
      toast.success('已添加')
      setTimeout(() => {
        uni.redirectTo({ url: `/packageRecord/pages/supply/detail?id=${supply.id}` })
      }, 320)
      return
    }

    const draft = {
      category,
      categoryCode: form.categoryCode || undefined,
      cover: form.cover || undefined,
      cycleDays: Number(form.cycleDays) || 1,
      deadline: form.deadline || undefined,
      fields: rowsToPayload(form.fields),
      note: form.note.trim() || undefined,
      quotaPeriod: form.quotaPeriod,
      quotaTarget: Number(form.quotaTarget) || 1,
      remindDate: form.remindDate || undefined,
      remindTime: form.remindTime.trim() || undefined,
      title: form.title.trim(),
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
  } finally {
    saving.value = false
  }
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
