<template>
  <view class="page">
    <wd-card custom-class="panel">
      <template #title>
        <view class="panel-head">
          <text class="panel-title">身材尺码</text>
          <text class="panel-action" @click="toBody">编辑</text>
        </view>
      </template>

      <wd-table :data="bodyRows" :border="false" :ellipsis="false">
        <wd-table-column prop="label" label="项目" width="40%" />
        <wd-table-column prop="value" label="数值" width="35%" />
        <wd-table-column prop="unit" label="单位" width="25%" />
      </wd-table>

      <view class="panel-foot">身高体重和三围，对着网购尺码表逐项比</view>
    </wd-card>

    <!-- 衣橱与其他档案各自成页，这一页只留入口和数量 -->
    <view class="entries">
      <ListCell :items="entryItems" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed } from "vue";

import ListCell, { type ListCellItem } from "@/components/ListCell.vue";
import { useBodyStore } from "@/store/modules/body"
import { useProfileDictionaryStore } from "@/store/modules/profile-dict"
import { useProfileStore } from '@/store/modules/profile'

const MEASURE_EDIT_PAGE = "/packageMine/pages/profile/edit";

const body = useBodyStore();
const profileDictionary = useProfileDictionaryStore();
const profile = useProfileStore();
const CLOTH_LEAVES = computed(
  () => {
    const root = profileDictionary.categories.find((node) => node.code === 'clothing')
    return root ? [root.code, ...root.children.map((child) => child.code)] : []
  },
);

/** 表里只答「记了多少」，空值写「未填」，不留白行 */
const bodyRows = computed(() =>
  body.measures.map((item) => ({
    label: item.label,
    unit: item.unit,
    value: item.value === null ? "未填" : `${item.value}`,
  })),
);

const archives = computed(() => profile.archives);
const clothes = computed(() =>
  archives.value.filter((thing) => thing.categoryCode && CLOTH_LEAVES.value.includes(thing.categoryCode)),
);
const others = computed(() =>
  archives.value.filter((thing) => !thing.categoryCode || !CLOTH_LEAVES.value.includes(thing.categoryCode)),
);

onShow(() => {
  void Promise.all([body.load(), profile.loadArchives()])
})

const entryItems = computed<ListCellItem[]>(() => [
  {
    key: "closet",
    title: "衣橱",
    value: `${clothes.value.length} 件`,
    to: "/packageMine/pages/profile/closet/index",
  },
  {
    key: "archive",
    title: "其他档案",
    value: `${others.value.length} 件`,
    to: "/packageMine/pages/profile/archive/index",
  },
]);

function toBody() {
  uni.navigateTo({ url: MEASURE_EDIT_PAGE });
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  padding: 16rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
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

  .panel-action {
    flex-shrink: 0;
    color: $tempo-blue;
  }
}

.panel-foot {
  display: block;
  padding: 16rpx 24rpx 20rpx;
  color: $tempo-ink3;
  font-size: 22rpx;
  line-height: 1.5;
}

.entries {
  margin-top: 40rpx;
}
</style>
