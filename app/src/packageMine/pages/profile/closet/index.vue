<template>
  <view class="page">
    <view class="head">
      <wd-search
        v-model="params.keyword"
        custom-class="head-search"
        hide-cancel
        placeholder-left
        placeholder="搜名称或尺码，如 牛仔裤 / 96"
        @clear="resetQuery"
        @search="resetQuery"
      />

      <wd-tabs
        :key="tabKey"
        v-model="activeCat"
        custom-class="head-tabs"
        color="#171717"
        inactive-color="#9a9a97"
        :animated="false"
      >
        <wd-tab v-for="cat in CATS" :key="cat.key" :name="cat.key" :title="cat.label" />
      </wd-tabs>
    </view>

    <scroll-view scroll-y class="body" :lower-threshold="120" @scrolltolower="loadMore">
      <view v-if="tiles.length" class="grid">
        <view
          v-for="tile in tiles"
          :key="tile.id"
          class="tile"
          hover-class="tile-hover"
          @click="openThing(tile.id)"
        >
          <view class="cover">
            <image v-if="tile.cover" class="cover-img" :src="tile.cover" mode="aspectFill" />
            <text v-else class="cover-letter">{{ tile.letter }}</text>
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

      <view v-if="archives.length" class="foot">
        <wd-loadmore
          custom-class="foot-more"
          :state="moreState"
          loading-text="加载中…"
          finished-text="没有更多了"
        />
      </view>

      <view class="body-pad" />
    </scroll-view>

    <view class="bar">
      <wd-button block size="large" type="primary" @click="addCloth">新增衣物</wd-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed, ref, unref, watch } from 'vue'

import { getProfileArchives, type ProfileArchive, type ProfileArchiveQuery } from '@/api/profile'
import { useProfileDictionaryStore } from '@/store/modules/dict/profile'
const profileDictionary = useProfileDictionaryStore()

const CLOTHING_ROOT = 'clothing'
const ALL_CAT = 'all'

onShow(() => {
  initView()
})

/** 列表自己 scroll，触底也是 initView：页码往后挪一页，再拉同一套条件 */
function loadMore() {
  if (loading.value || !hasMore.value) return
  params.value.pageNum += 1
  initView()
}

/** 列表状态由本页自己持有，不走 store */
const loading = ref(false)
/** 本页返回条数少于 pageSize，就是最后一页了 */
const hasMore = ref(false)

/** 交给 wd-loadmore：undefined＝还有下一页但没在加载，组件什么都不渲染 */
const moreState = computed<'loading' | 'finished' | undefined>(() =>
  loading.value ? 'loading' : hasMore.value ? undefined : 'finished',
)

/** 字典里的「衣物」节点，叶子取它下面的 children */
const clothing = computed(() =>
  profileDictionary.categories.find((node) => node.code === CLOTHING_ROOT),
)

/** Tabs */
const activeCat = ref(ALL_CAT)
const LEAVES = computed(() => clothing.value?.children ?? [])
const CATS = computed(() => [
  { key: ALL_CAT, label: '全部' },
  ...LEAVES.value.map((leaf) => ({ key: leaf.code, label: leaf.label })),
])
/** wd-tabs 指示线只在 mounted 量一次，tab 集合一变就重挂，避免字典晚到时线停在旧位置 */
const tabKey = computed(() => CATS.value.map((cat) => cat.key).join('|'))
// 切 tab 就是把条件恢复默认再拉
watch(activeCat, resetQuery)

/** 搜索 */
async function resetQuery() {
  params.value.categoryCode = activeCat.value === ALL_CAT ? '' : activeCat.value
  params.value.pageNum = 1
  await initView()
}

/** 查询条件：全页一份，翻页只动 pageNum */
const params = ref<ProfileArchiveQuery>({
  scope: 'closet',
  keyword: '',
  categoryCode: '',
  pageNum: 1,
  pageSize: 10,
})
const archives = ref<ProfileArchive[]>([])
/** 通用入口：按 params 拉一页，页码是 1 就整页换，往后就是续页追加 */
async function initView() {
  if (loading.value) return

  loading.value = true
  const res = await getProfileArchives(unref(params))
  archives.value = params.value.pageNum > 1 ? [...archives.value, ...res.rows] : res.rows
  hasMore.value = res.rows.length >= params.value.pageSize
  loading.value = false
}

/** 网格一格只放两条摘要，多了挤不进两列 */
const SPEC_FIELDS = 2
interface ClothTile {
  id: string
  letter: string
  title: string
  spec: string
  /** 封面图地址，没传就是空串，格子退回首字母 */
  cover: string
}
const tiles = computed<ClothTile[]>(() =>
  archives.value.map((thing) => ({
    id: String(thing.id),
    letter: letterOf(thing.title),
    spec: specOf(thing),
    title: thing.title,
    cover: thing.cover ?? '',
  })),
)
function letterOf(title: string): string {
  return title.trim().charAt(0) || '衣'
}
// 格子里只给「腰围 78 · 裤长 96」这种最小可比信息
function specOf(thing: ProfileArchive): string {
  const parts = (thing.attrs ?? [])
    .filter((attr) => attr.value.trim())
    .slice(0, SPEC_FIELDS)
    .map((attr) => (attr.label.trim() ? `${attr.label} ${attr.value}` : attr.value))
  return parts.length ? parts.join(' · ') : '未填参数'
}

const emptyText = computed(() => {
  if ((params.value.keyword ?? '').trim()) {
    return '没搜到，换个名称或尺码试试'
  }
  if (activeCat.value !== ALL_CAT) {
    const cat = CATS.value.find((item) => item.key === activeCat.value)
    return `还没有${cat?.label ?? ''}的衣物`
  }
  return '衣橱还空着，先把常穿的那件录进来'
})

function openThing(id: string) {
  uni.navigateTo({ url: `/packageMine/pages/profile/thing/detail?id=${id}` })
}

function addCloth() {
  uni.navigateTo({ url: '/packageRecord/pages/task/create?kind=supply&form=archive' })
}
</script>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
}

.head {
  flex: none;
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

/* head 留在流内，只有这块列表自己滚（同首页写法） */
.body {
  flex: 1;
  min-height: 0;
}

/* 给固定的底部按钮让位 */
.body-pad {
  height: calc(180rpx + env(safe-area-inset-bottom));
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

/* 封面：有图直接铺满，没图退回首字母占位 */
.cover {
  position: relative;
  overflow: hidden;
  height: 220rpx;
  background: $tempo-fill;
}

.cover-img {
  display: block;
  width: 100%;
  height: 100%;
}

.cover-letter {
  position: absolute;
  top: 50%;
  left: 50%;
  color: $tempo-ink2;
  font-size: 60rpx;
  font-weight: 600;
  line-height: 1;
  transform: translate(-50%, -50%);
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

.foot {
  padding: 12rpx 32rpx 0;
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
