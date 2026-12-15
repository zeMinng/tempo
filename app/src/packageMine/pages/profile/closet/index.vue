<template>
  <view class="page">
    <view class="head">
      <wd-search
        v-model="keyword"
        custom-class="head-search"
        hide-cancel
        placeholder-left
        placeholder="搜名称或尺码，如 牛仔裤 / 96"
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

    <view v-if="tiles.length" class="grid">
      <view
        v-for="tile in tiles"
        :key="tile.id"
        class="tile"
        hover-class="tile-hover"
        @click="openThing(tile.id)"
      >
        <view class="cover">
          <text class="cover-letter">{{ tile.letter }}</text>
        </view>
        <view class="tile-body">
          <text class="tile-name">{{ tile.title }}</text>
          <text class="tile-spec">{{ tile.spec }}</text>
        </view>
      </view>
    </view>

    <view v-else class="empty">
      <wd-empty :tip="emptyText" />
    </view>

    <view class="bar">
      <wd-button block size="large" type="primary" @click="addCloth">新增衣物</wd-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import type { ProfileArchive } from '@/api/profile'
import { useProfileDictionaryStore } from '@/store/modules/profile-dict'
import { useProfileStore } from '@/store/modules/profile'

/** 网格一格只放两条摘要，多了挤不进两列 */
const SPEC_FIELDS = 2

const profileDictionary = useProfileDictionaryStore()
const profile = useProfileStore()
const activeCat = ref('all')
const keyword = ref('')

/** 胶囊取服务端字典「衣物」下的叶子，顺序即胶囊顺序 */
const LEAVES = computed(
  () => profileDictionary.categories.find((node) => node.code === 'clothing')?.children ?? [],
)
const CLOTHING_CODES = computed(() => [
  ...(profileDictionary.categories.find((node) => node.code === 'clothing') ? ['clothing'] : []),
  ...LEAVES.value.map((leaf) => leaf.code),
])
const CATS = computed(() => [
  { key: 'all', label: '全部' },
  ...(profileDictionary.categories.find((node) => node.code === 'clothing') ? [{ key: 'clothing', label: '衣物' }] : []),
  ...LEAVES.value.map((leaf) => ({ key: leaf.code, label: leaf.label })),
])

const clothes = computed(() => profile.archives.filter((thing) => thing.categoryCode && CLOTHING_CODES.value.includes(thing.categoryCode)))

onShow(() => {
  void profile.loadArchives()
})

function letterOf(title: string): string {
  return title.trim().charAt(0) || '衣'
}

/** 格子里只给「腰围 78 · 裤长 96」这种最小可比信息 */
function specOf(thing: ProfileArchive): string {
  const parts = (thing.attrs ?? [])
    .filter((attr) => attr.value.trim())
    .slice(0, SPEC_FIELDS)
    .map((attr) => (attr.label.trim() ? `${attr.label} ${attr.value}` : attr.value))
  return parts.length ? parts.join(' · ') : '未填参数'
}

interface ClothTile {
  id: string
  letter: string
  title: string
  spec: string
}

/** 搜索同时命中名称和尺码，买衣服时常按数字找 */
function matches(thing: ProfileArchive, key: string): boolean {
  if (!key) {
    return true
  }
  const haystack = [thing.title, ...(thing.attrs ?? []).flatMap((attr) => [attr.label, attr.value])]
    .join(' ')
    .toLowerCase()
  return haystack.includes(key)
}

const tiles = computed<ClothTile[]>(() => {
  const key = keyword.value.trim().toLowerCase()
  return clothes.value
    .filter((thing) => activeCat.value === 'all' || thing.categoryCode === activeCat.value)
    .filter((thing) => matches(thing, key))
    .map((thing) => ({
      id: String(thing.id),
      letter: letterOf(thing.title),
      spec: specOf(thing),
      title: thing.title,
    }))
})

const emptyText = computed(() => {
  if (!clothes.value.length) {
    return '衣橱还空着，先把常穿的那件录进来'
  }
  if (keyword.value.trim()) {
    return '没搜到，换个名称或尺码试试'
  }
  const cat = CATS.value.find((item) => item.key === activeCat.value)
  return `还没有${cat?.label ?? ''}的档案`
})

function openThing(id: string) {
  uni.navigateTo({ url: `/packageMine/pages/profile/thing/detail?id=${id}` })
}

function addCloth() {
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

.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  padding: 20rpx 32rpx 0;
}

.tile {
  width: 335rpx;
  overflow: hidden;
  border-radius: 8px;
  background: $tempo-panel;
}

.tile-hover {
  background: $tempo-fill;
}

/* 封面先占位：等物件支持封面图，这里直接换成 wd-img */
.cover {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 220rpx;
  background: $tempo-fill;
}

.cover-letter {
  color: $tempo-ink2;
  font-size: 60rpx;
  font-weight: 600;
  line-height: 1;
}

.tile-body {
  padding: 14rpx 20rpx 18rpx;
}

.tile-name {
  display: block;
  overflow: hidden;
  color: $tempo-ink;
  font-size: 28rpx;
  font-weight: 500;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tile-spec {
  display: block;
  margin-top: 6rpx;
  overflow: hidden;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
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
