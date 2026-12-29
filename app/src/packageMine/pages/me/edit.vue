<template>
  <view class="page">
    <wd-form
      ref="formRef"
      custom-class="form-card"
      :model="form"
      :schema="schema"
      error-type="message"
      size="large"
      border
      center
    >
      <wd-form-item prop="value" :title="config?.title ?? ''" required>
        <wd-input
          v-model="form.value"
          :placeholder="config?.placeholder ?? ''"
          :maxlength="config?.maxlength ?? 20"
          focus
          clearable
        />
      </wd-form-item>
    </wd-form>

    <view class="bar">
      <wd-button
        type="primary"
        size="large"
        block
        :loading="saving"
        :disabled="!changed"
        @click="save"
      >
        保存
      </wd-button>
    </view>

    <wd-toast selector="profileEdit" />
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { type FormSchema, useToast } from '@wot-ui/ui'
import { computed, reactive, ref } from 'vue'

import { updateProfile } from '@/api/auth'
import { useUserStore } from '@/store/modules/user'

/** 一个字段一项配置：以后加签名、城市，只在这里加一行 */
interface FieldConfig {
  /** 对应 updateProfile 的字段名 */
  key: 'nickname'
  /** 行标题，同时用作页面标题 */
  title: string
  placeholder: string
  maxlength: number
  /** 当前值，用于回填和判断是否改动 */
  current: () => string
  /** 提交动作，保证字段名和 payload 一一对应 */
  apply: (value: string) => Promise<void>
}

const userStore = useUserStore()
const toast = useToast('profileEdit')
const formRef = ref()
const form = reactive({ value: '' })
const current = ref('')
const config = ref<FieldConfig | null>(null)
const saving = ref(false)

const FIELDS: Record<string, FieldConfig> = {
  nickname: {
    key: 'nickname',
    title: '昵称',
    placeholder: '最多 20 个字',
    maxlength: 20,
    current: () => userStore.nickname,
    apply: async (value) => {
      const profile = await updateProfile({ nickname: value })
      userStore.setProfile(profile)
    },
  },
}

const changed = computed(() => form.value.trim() !== current.value)

const schema: FormSchema = {
  validate(model) {
    const issues = []
    const text = String(model.value ?? '').trim()
    const title = config.value?.title ?? '内容'
    if (!text) {
      issues.push({ path: ['value'], message: `请输入${title}` })
    } else if (config.value && text.length > config.value.maxlength) {
      issues.push({ path: ['value'], message: `最多 ${config.value.maxlength} 个字` })
    }
    return issues
  },
}

onLoad((query) => {
  const found = FIELDS[String(query?.field ?? '')]
  if (!found) {
    toast.error('未知的编辑项')
    setTimeout(() => uni.navigateBack(), 600)
    return
  }
  config.value = found
  current.value = found.current()
  form.value = current.value
  uni.setNavigationBarTitle({ title: found.title })
})

async function save() {
  const validation = await formRef.value?.validate()
  if (!validation?.valid || !config.value) {
    return
  }
  saving.value = true
  try {
    await config.value.apply(form.value.trim())
    toast.success('已保存')
    setTimeout(() => uni.navigateBack(), 600)
  } catch {
    toast.error('保存失败，请重试')
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  height: 100%;
  padding: 12rpx 32rpx calc(160rpx + env(safe-area-inset-bottom));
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

:deep(.form-card) {
  border-radius: 8px;
  overflow: hidden;
}
</style>
