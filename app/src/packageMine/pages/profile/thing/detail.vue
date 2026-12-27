<template>
  <view class="page">
    <view v-if="!thing" class="panel empty">
      <text class="empty-text">物件不存在或已被删除</text>
    </view>

    <template v-else>
      <!-- 名字交给原生导航栏，这里只留一层归属说明 -->
      <view class="hero">
        <view v-if="thing.cover" class="cover">
          <image class="cover-img" :src="thing.cover" mode="aspectFill" @click="previewCover" />
        </view>
        <text class="kicker">{{ kicker }} · {{ thing.place || '未标注位置' }}</text>
      </view>

      <view class="stack">
        <wd-card custom-class="panel">
          <template #title>
            <view class="panel-head">
              <text class="panel-title">规格参数</text>
              <text class="panel-hint">{{ attrRows.length }} 项</text>
            </view>
          </template>

          <wd-table :data="attrRows" :border="false" :ellipsis="false">
            <wd-table-column prop="label" label="参数" width="40%" />
            <wd-table-column prop="value" label="数值" width="60%" />
          </wd-table>

          <view class="panel-foot">录档案时按标签逐项填，空着的写「未填」</view>
        </wd-card>

        <!-- 身围只对衣物有意义：家电、证件的档案不摆身体数据 -->
        <wd-card v-if="showsBody" custom-class="panel">
          <template #title>
            <view class="panel-head">
              <text class="panel-title">我的身围</text>
              <text class="panel-hint">差值 = 本件 − 我的</text>
            </view>
          </template>

          <wd-table :data="bodyRows" :border="false" :ellipsis="false">
            <wd-table-column prop="label" label="部位" width="30%" />
            <wd-table-column prop="value" label="我的" width="34%" />
            <wd-table-column prop="diff" align="right" label="差值" width="36%" />
          </wd-table>

          <view class="panel-foot">正数是这件比身上宽出的量，负数说明这件比身上还窄</view>
        </wd-card>

        <wd-card v-if="thing.note" custom-class="panel">
          <template #title>
            <view class="panel-head">
              <text class="panel-title">备注</text>
            </view>
          </template>

          <text class="note-text">{{ thing.note }}</text>
        </wd-card>
      </view>

      <text class="footnote">档案只存参数，不进首页也不催提醒</text>
      <view class="actions">
        <wd-button block size="large" type="danger" variant="plain" @click="deleteArchive"
          >删除</wd-button
        >
        <wd-button block size="large" @click="editArchive">编辑档案</wd-button>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import {
  deleteProfileArchive,
  getProfileArchive,
  getProfileMeasures,
  type ProfileArchive,
} from '@/api/profile'
import { BODY_FIELDS } from '@/packageMine/constants/body-measures'
import { useArchiveStore } from '@/store/modules/user/archive'
import { useMeasurementsStore } from '@/store/modules/user/measurements'
import { categoryRoot, displayCategory } from '@/utils/home-entry'

const archives = useArchiveStore()
const measurements = useMeasurementsStore()
const thing = ref<ProfileArchive | null>(null)

onLoad(async (query) => {
  const id = typeof query?.id === 'string' ? query.id : ''
  if (id) {
    const [archive, measures] = await Promise.all([getProfileArchive(id), getProfileMeasures()])
    measurements.set(measures)
    archives.upsert(archive)
    thing.value = archive
  }
  if (thing.value) {
    uni.setNavigationBarTitle({ title: thing.value.title })
  }
})

function editArchive() {
  if (thing.value)
    uni.navigateTo({
      url: `/packageRecord/pages/task/create?kind=supply&form=archive&id=${thing.value.id}`,
    })
}

function previewCover() {
  const cover = thing.value?.cover
  if (!cover) return
  uni.previewImage({ urls: [cover] })
}

function deleteArchive() {
  if (!thing.value) return
  uni.showModal({
    title: '删除档案',
    content: `确定删除「${thing.value.title}」吗？`,
    confirmText: '删除',
    confirmColor: '#d94b45',
    success: async ({ confirm }) => {
      if (!confirm || !thing.value) return
      await deleteProfileArchive(thing.value.id)
      archives.remove(thing.value.id)
      uni.navigateBack()
    },
  })
}

const kicker = computed(() => displayCategory(thing.value?.category))

/** 参数表：表头由列组件给，这里只给「名称 + 值」，空值写「未填」不空行 */
const attrRows = computed(() =>
  (thing.value?.attrs ?? [])
    .filter((attr) => attr.label.trim() || attr.value.trim())
    .map((attr) => ({
      label: attr.label.trim() || '参数',
      value: attr.value.trim() || '未填',
    })),
)

/** 衣物才和身围有关系，其余档案不摆这张表 */
const showsBody = computed(() => categoryRoot(thing.value?.category) === '衣物')

/** 值可能写成「96cm」「约 78」，取第一段数字参与比较 */
function numberOf(text?: string): number | null {
  const matched = (text ?? '').match(/-?\d+(?<decimal>\.\d+)?/)
  return matched ? Number(matched[0]) : null
}

/** 差值 = 本件 − 我的：正数是这件比身上宽出的量（松量），负数说明这件比身上还窄 */
function diffText(label: string, mine: number | null): string {
  if (mine === null) {
    return '—'
  }
  const row = (thing.value?.attrs ?? []).find((attr) => attr.label.trim() === label)
  const garment = numberOf(row?.value)
  if (garment === null) {
    return '—'
  }
  const diff = Math.round((garment - mine) * 10) / 10
  if (diff === 0) {
    return '0'
  }
  return `${diff > 0 ? '+' : ''}${diff}`
}

const bodyRows = computed(() =>
  BODY_FIELDS.map((field) => {
    const mine = measurements.values[field.key] ?? null
    return {
      diff: diffText(field.label, mine),
      label: field.label,
      value: mine === null ? '未填' : `${mine} ${field.unit}`,
    }
  }),
)
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 16rpx 32rpx calc(200rpx + env(safe-area-inset-bottom));
}

.actions {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 9;
  display: flex;
  gap: 16rpx;
  padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1px solid $tempo-line;
  background: $tempo-panel;
}

/* 名字在导航栏，这里只留一行归属，别和大标题抢层级 */
.hero {
  display: flex;
  flex-direction: column;
  padding: 4rpx 4rpx 24rpx;
}

.kicker {
  color: $tempo-ink3;
  font-size: 24rpx;
  line-height: 1.5;
}

/* 封面：有图才占位，点一下全屏看 */
.cover {
  overflow: hidden;
  margin-bottom: 16rpx;
  border-radius: 8px;
}
.cover-img {
  display: block;
  width: 100%;
  height: 320rpx;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

:deep(.panel) {
  margin: 0;

  .wd-card__title {
    border-bottom: 1px solid $tempo-line;
  }
}

.panel-head {
  width: 100%;
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  .panel-title {
    font-weight: 600;
  }

  .panel-hint {
    flex-shrink: 0;
    color: $tempo-ink3;
    font-size: 22rpx;
  }
}

.panel-foot {
  display: block;
  padding: 16rpx 24rpx 20rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.5;
}

.note-text {
  display: block;
  padding: 20rpx 24rpx 24rpx;
  color: $tempo-ink2;
  font-size: 26rpx;
  line-height: 1.6;
}

.footnote {
  display: block;
  margin-top: 32rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.6;
  text-align: center;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240rpx;
  border-radius: 8px;
  background: $tempo-panel;
}

.empty-text {
  color: $tempo-ink3;
  font-size: 26rpx;
  line-height: 1.6;
}
</style>
