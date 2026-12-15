<template>
  <view class="page">
    <view class="head">
      <wd-search
        v-model="keyword"
        custom-class="head-search"
        hide-cancel
        placeholder-left
        placeholder="搜名称或参数，如 净化器 / M4"
      />

      <wd-tabs
        v-model="activeCat"
        custom-class="head-tabs"
        color="#171717"
        inactive-color="#9a9a97"
        :animated="false"
      >
        <wd-tab v-for="cat in CATS" :key="cat.key" :name="cat.key" :title="cat.label" />
      </wd-tabs>
    </view>

    <view v-if="rows.length" class="list">
      <ListCell :items="rows" />
    </view>

    <view v-else class="empty">
      <wd-empty :tip="emptyText" />
    </view>

    <view class="bar">
      <wd-button block size="large" type="primary" @click="addArchive">新增档案</wd-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import type { ProfileArchive } from '@/api/profile'
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'
import { useProfileDictionaryStore } from '@/store/modules/profile-dict'
import { useProfileStore } from '@/store/modules/profile'
import { categoryRoot } from '@/utils/home-entry'

/** 衣物归衣橱页，这一页收其余档案 */
const profileDictionary = useProfileDictionaryStore()
const CLOTH_LEAVES = computed(
  () => {
    const root = profileDictionary.categories.find((node) => node.code === 'clothing')
    return root ? [root.code, ...root.children.map((child) => child.code)] : []
  },
)

/** 行尾只放一个最有辨识度的参数，按优先级取，都没有就退回第一个参数 */
const KEY_FIELDS = ['型号', '有效期', '额定', '规格', '尺寸']

const profile = useProfileStore()
const activeCat = ref('all')
const keyword = ref('')

function leafOf(thing: Pick<ProfileArchive, 'category'>): string {
  return thing.category?.split('›').pop()?.trim() ?? ''
}

const archives = computed(() =>
  profile.archives.filter((thing) => !thing.categoryCode || !CLOTH_LEAVES.value.includes(thing.categoryCode)),
)

onShow(() => {
  void profile.loadArchives()
})

/** 分段取档案里实际出现的一级类别，顺序跟字典一致，未分类沉底 */
const groups = computed(() => {
  const labels = [...new Set(archives.value.map((thing) => categoryRoot(thing.category)))]
  // eslint-disable-next-line unicorn/no-array-sort -- 已复制一份，不动 Map
  return labels.sort((left, right) => {
    const categories = profileDictionary.categories
    const leftIndex = categories.findIndex((node) => node.label === left)
    const rightIndex = categories.findIndex((node) => node.label === right)
    const leftOrder = leftIndex === -1 ? categories.length : leftIndex
    const rightOrder = rightIndex === -1 ? categories.length : rightIndex
    return leftOrder - rightOrder
  })
})

const CATS = computed(() => [
  { key: 'all', label: '全部' },
  ...groups.value.map((label) => ({ key: label, label })),
])

/** 副标题：子类兜位置，两样都没有就写「未填位置」，不留空行 */
function subOf(thing: ProfileArchive): string {
  const parts = [leafOf(thing), thing.place?.trim()].filter((part) => part && part.length > 0)
  if (parts.length === 0) {
    return '未填位置'
  }
  return parts.join(' · ')
}

function keyOf(thing: ProfileArchive): string {
  const filled = (thing.attrs ?? []).filter((attr) => attr.value.trim())
  const picked =
    KEY_FIELDS.map((label) => filled.find((attr) => attr.label.trim() === label)).find(
      (attr) => attr !== undefined,
    ) ?? filled[0]
  return picked ? picked.value.trim() : ''
}

/** 搜索同时命中名称和参数，找东西时常按型号、日期捞 */
function matches(thing: ProfileArchive, key: string): boolean {
  if (!key) {
    return true
  }
  const haystack = [thing.title, thing.place ?? '', ...(thing.attrs ?? []).flatMap((attr) => [attr.label, attr.value])]
    .join(' ')
    .toLowerCase()
  return haystack.includes(key)
}

/** 列表行直接交给 ListCell：标题、副行、行尾值三件事它都管 */
const rows = computed<ListCellItem[]>(() => {
  const key = keyword.value.trim().toLowerCase()
  return archives.value
    .filter((thing) => activeCat.value === 'all' || categoryRoot(thing.category) === activeCat.value)
    .filter((thing) => matches(thing, key))
    .map((thing) => ({
      key: String(thing.id),
      title: thing.title,
      label: subOf(thing),
      value: keyOf(thing),
      to: `/packageMine/pages/profile/thing/detail?id=${thing.id}`,
    }))
})

const emptyText = computed(() => {
  if (!archives.value.length) {
    return '还没有其他档案，家电、证件、数码都能放这儿'
  }
  if (keyword.value.trim()) {
    return '没搜到，换个名称或型号试试'
  }
  const cat = CATS.value.find((item) => item.key === activeCat.value)
  return `还没有${cat?.label ?? ''}的档案`
})

function addArchive() {
  uni.navigateTo({ url: '/packageRecord/pages/item/create?kind=thing&form=archive' })
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding-bottom: calc(220rpx + env(safe-area-inset-bottom));
}

.head {
  overflow: hidden;
  padding: 8px 32rpx 0;
  background: $tempo-panel;

  :deep(.head-search) {
    --wot-search-padding: 0;
    --wot-search-bg: transparent;
    --wot-search-plain-block-bg: #{$tempo-fill};
    --wot-search-input-radius: 8px;
  }

  :deep(.head-tabs) {
    --wot-tabs-nav-bg: transparent;
    --wot-tabs-nav-item-padding: 22rpx 26rpx;
  }
}

.list {
  padding: 20rpx 32rpx 0;
}

.empty {
  padding: 120rpx 32rpx;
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
