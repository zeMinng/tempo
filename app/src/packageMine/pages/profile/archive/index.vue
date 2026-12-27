<template>
  <view class="page">
    <view class="head">
      <wd-search
        v-model="params.keyword"
        custom-class="head-search"
        hide-cancel
        placeholder-left
        placeholder="搜名称或参数，如 净化器 / M4"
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
      <view v-if="rows.length" class="list">
        <ListCell :items="rows" />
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
      <wd-button block size="large" type="primary" @click="addArchive">新增档案</wd-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed, ref, unref, watch } from 'vue'

import {
  getProfileArchives,
  type ProfileArchive,
  type ProfileArchiveCategoryCount,
  type ProfileArchiveQuery,
} from '@/api/profile'
import ListCell, { type ListCellItem } from '@/components/ListCell.vue'

const PAGE_SIZE = 20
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

/** Tabs 来自服务端给的一级分类分布：全部 + 有数据的分类 */
const categoryCounts = ref<ProfileArchiveCategoryCount[]>([])
const activeCat = ref(ALL_CAT)
const CATS = computed(() => [
  { key: ALL_CAT, label: '全部' },
  ...categoryCounts.value.map((cat) => ({ key: cat.categoryCode, label: cat.label })),
])
/**
 * wd-tabs 的指示线只在 mounted 时量一次，tab 数量变了不会重算。
 * 这页的 tab 是接口回来后才补上的，所以 tab 集合一变就让它重挂，指示线才会量到最终位置。
 */
const tabKey = computed(() => CATS.value.map((cat) => cat.key).join('|'))

/** 查询条件：全页一份，翻页只动 pageNum */
const params = ref<ProfileArchiveQuery>({
  scope: 'other',
  keyword: '',
  categoryCode: '',
  pageNum: 1,
  pageSize: PAGE_SIZE,
})
const archives = ref<ProfileArchive[]>([])
/** 通用入口：按 params 拉一页，页码是 1 就整页换，往后就是续页追加 */
async function initView() {
  if (loading.value) return

  loading.value = true
  const res = await getProfileArchives(unref(params))
  archives.value = params.value.pageNum > 1 ? [...archives.value, ...res.rows] : res.rows
  categoryCounts.value = res.categoryCounts ?? []
  hasMore.value = res.rows.length >= params.value.pageSize
  loading.value = false
}

/** 换条件（搜索、切 tab）：分类跟 tab 走，分页回默认 */
async function resetQuery() {
  params.value.categoryCode = activeCat.value === ALL_CAT ? '' : activeCat.value
  params.value.pageNum = 1
  await initView()
}

/** 切 tab 就是把条件恢复默认再拉 */
watch(activeCat, resetQuery)

/** 行尾只放一个最有辨识度的参数，按优先级取，都没有就退回第一个参数 */
const KEY_FIELDS = ['型号', '有效期', '额定', '规格', '尺寸']

function leafOf(thing: Pick<ProfileArchive, 'category'>): string {
  return thing.category?.split('›').pop()?.trim() ?? ''
}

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

/** 列表行直接交给 ListCell：标题、副行、行尾值三件事它都管 */
const rows = computed<ListCellItem[]>(() =>
  archives.value.map((thing) => ({
    key: String(thing.id),
    title: thing.title,
    label: subOf(thing),
    value: keyOf(thing),
    thumb: thing.cover ?? '',
    to: `/packageMine/pages/profile/thing/detail?id=${thing.id}`,
  })),
)

const emptyText = computed(() => {
  if ((params.value.keyword ?? '').trim()) {
    return '没搜到，换个名称或型号试试'
  }
  if (activeCat.value !== ALL_CAT) {
    const cat = CATS.value.find((item) => item.key === activeCat.value)
    return `还没有${cat?.label ?? ''}的档案`
  }
  return '还没有其他档案，家电、证件、数码都能放这儿'
})

function addArchive() {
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

.list {
  padding: 20rpx 32rpx 0;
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
