<template>
  <view class="page">
    <wd-form
      ref="formRef"
      custom-class="form-card"
      :model="model"
      :schema="formSchema"
      error-type="message"
      size="large"
      border
      center
      value-align="right"
    >
      <wd-form-item
        v-for="field in fields"
        :key="field.key"
        :prop="field.key"
        title-width="200rpx"
      >
        <template #title>
          <text class="field-name">{{ field.label }}</text>
          <text class="field-unit">{{ field.unit }}</text>
        </template>

        <wd-input-number
          v-model="model[field.key]"
          :min="0"
          :max="field.max"
          :step="field.step"
          :precision="field.precision"
          :allow-null="true"
          long-press
          round
          input-width="120rpx"
          placeholder="未填"
        />
      </wd-form-item>
    </wd-form>

    <text class="hint">留空就是不记录；脚长按鞋码表的毫米填，体重可带一位小数</text>

    <view class="bar">
      <wd-button block size="large" @click="save">保存</wd-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { FormSchema } from '@wot-ui/ui'
import { onLoad } from '@dcloudio/uni-app'
import { reactive, ref } from 'vue'

import { type BodyMeasure, useBodyStore } from '@/store/modules/body'
import { createIssueCollector } from '@/utils/auth-form'

/** 只有一个地方改的单位不改数，改的是步进和精度 */
const TUNING: Record<string, { step: number; precision: number; max: number }> = {
  foot: { step: 5, precision: 0, max: 350 },
  weight: { step: 0.5, precision: 1, max: 200 },
}
const DEFAULT_TUNING = { step: 1, precision: 0, max: 200 }

interface Field extends BodyMeasure {
  step: number
  precision: number
  max: number
}

type MeasureModel = Record<string, number | string>

const body = useBodyStore()
const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)

const fields: Field[] = body.measures.map((item) => ({
  ...item,
  ...(TUNING[item.key] ?? DEFAULT_TUNING),
}))

/** 空值用空串，交给组件显示「未填」，不让 null 混进受控输入 */
const model = reactive<MeasureModel>(
  Object.fromEntries(body.measures.map((item) => [item.key, item.value ?? ''])),
)

const formSchema: FormSchema = {
  validate(value) {
    const form = createIssueCollector<MeasureModel>()
    for (const field of fields) {
      form.range(field.key, value[field.key], {
        min: 1,
        max: field.max,
        message: `${field.label}要填 1–${field.max} ${field.unit} 之间的数`,
      })
    }
    return form.issues
  },
}

onLoad(async () => {
  await body.load()
  for (const field of fields) {
    model[field.key] = body.measures.find((item) => item.key === field.key)?.value ?? ''
  }
})

async function save() {
  const validation = await formRef.value?.validate()
  if (!validation?.valid) return

  const patch: Record<string, number | null> = {}
  for (const field of fields) {
    const raw = model[field.key]
    const value = typeof raw === 'number' ? raw : Number(raw)
    patch[field.key] = raw === '' || !Number.isFinite(value) ? null : value
  }
  await body.update(patch)
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 16rpx 32rpx calc(180rpx + env(safe-area-inset-bottom));
}

:deep(.form-card) {
  border-radius: 8px;
  overflow: hidden;
}

:deep(.wd-input-number) {
  display: inline-flex;
}

.field-unit {
  margin-left: 8rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
}

.hint {
  display: block;
  padding: 20rpx 8rpx 0;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.6;
}

.bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1px solid $tempo-line;
  background: $tempo-panel;
}
</style>
