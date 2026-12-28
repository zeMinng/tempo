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
        <view class="kicker">
          <text v-if="categoryText" class="kicker-cat">{{ categoryText }}</text>
          <text v-if="placeText" class="kicker-place">{{ placeText }}</text>
        </view>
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

        <!-- 身围只摆这件标过的部位：比不上的不占行，一列「—」等于没信息 -->
        <wd-card v-if="bodyRows.length" custom-class="panel">
          <template #title>
            <view class="panel-head">
              <text class="panel-title">我的身围</text>
              <text class="panel-hint">{{ bodyRows.length }} 项可比</text>
            </view>
          </template>

          <wd-table :data="bodyRows" :border="false" :ellipsis="false">
            <wd-table-column prop="label" label="部位" width="30%" />
            <wd-table-column prop="value" label="我的" width="34%" />
            <wd-table-column prop="diff" align="right" label="差值" width="36%" />
          </wd-table>

          <view class="panel-foot">只列这件标过的部位，正数是宽出的量，负数说明比身上还窄</view>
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
const archives = useArchiveStore()
const measurements = useMeasurementsStore()

onLoad((query) => {
  const id = typeof query?.id === 'string' ? query.id : ''
  initView(id)
})

/** 物件详情接口 */
const thing = ref<ProfileArchive | null>(null)
async function initView(id: string) {
  if (!id) return

  const [archive, measures] = await Promise.all([getProfileArchive(id), getProfileMeasures()])
  archives.upsert(archive)
  measurements.set(measures)
  thing.value = archive

  uni.setNavigationBarTitle({ title: thing.value.title })
}

/** 编辑与删除档案 */
function editArchive() {
  if (!thing.value) return

  uni.navigateTo({
    url: `/packageRecord/pages/task/create?kind=supply&form=archive&id=${thing.value.id}`,
  })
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

/** 预览图片 */
function previewCover() {
  const cover = thing.value?.cover
  if (!cover) return
  uni.previewImage({ urls: [cover] })
}

/** 归属行：分类走面包屑、位置单独一枚胶囊，哪项没填就不占位 */
const categoryText = computed(() =>
  (thing.value?.category ?? '')
    .split('›')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' › '),
)
const placeText = computed(() => thing.value?.place?.trim() ?? '')

/** 规格参数表：空值写「未填」不空行 */
const attrRows = computed(() => {
  return (thing.value?.attrs ?? [])
    .filter((attr) => attr.label.trim() || attr.value.trim())
    .map((attr) => ({
      label: attr.label.trim() || '参数',
      value: attr.value.trim() || '未填',
    }))
  }
)

/** 我的身围表 */
// 值可能写成「96cm」「约 78」，取第一段数字参与比较
function numberOf(text?: string): number | null {
  const matched = (text ?? '').match(/-?\d+(?<decimal>\.\d+)?/)
  return matched ? Number(matched[0]) : null
}
// 差值 = 本件 − 我的：正数是这件比身上宽出的量（松量），负数说明这件比身上还窄
function diffText(garment: number, mine: number): string {
  const diff = Math.round((garment - mine) * 10) / 10
  if (diff === 0) {
    return '0'
  }
  return `${diff > 0 ? '+' : ''}${diff}`
}
// 只比这件自己标过的部位：羽绒服只有胸围就只出一行，缺的项不铺满整列表
const bodyRows = computed(() => {
  const attrs = thing.value?.attrs ?? []
  return BODY_FIELDS.flatMap((field) => {
    const row = attrs.find((attr) => attr.label.trim() === field.label)
    const garment = numberOf(row?.value)
    if (garment === null) {
      return []
    }
    const mine = measurements.values[field.key] ?? null
    return [
      {
        diff: mine === null ? '待填' : diffText(garment, mine),
        label: field.label,
        value: mine === null ? '未填' : `${mine} ${field.unit}`,
      },
    ]
  })
})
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

.hero {
  display: flex;
  flex-direction: column;
  padding: 4rpx 4rpx 24rpx;

  .cover {
    overflow: hidden;
    margin-bottom: 16rpx;
    border-radius: 8px;

    .cover-img {
      display: block;
      width: 100%;
      height: 320rpx;
    }
  }

  .kicker {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12rpx;

    .kicker-cat {
      flex: 0 1 auto;
      min-width: 0;
      overflow: hidden;
      color: $tempo-ink3;
      font-size: 24rpx;
      line-height: 1.5;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* 位置单独一枚胶囊，和分类拉开层级 */
    .kicker-place {
      flex: none;
      padding: 2rpx 16rpx;
      border-radius: 999rpx;
      background: $tempo-fill;
      color: $tempo-ink2;
      font-size: 22rpx;
      line-height: 1.5;
    }
  }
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

  .empty-text {
    color: $tempo-ink3;
    font-size: 26rpx;
    line-height: 1.6;
  }
}
</style>
