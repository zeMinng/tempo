<template>
  <view class="list-group">
    <wd-cell-group :title="title" :value="count" size="large" border insert center>
      <wd-cell
        v-for="(row, index) in rows"
        :key="row.key"
        :title="row.title"
        :label="row.meta"
        :value="row.value"
        :border="index > 0"
        :is-link="row.link ?? Boolean(row.to)"
        :custom-style="toneStyleOf(row)"
        ellipsis
        @click="onSelect(row)"
      >
        <!-- 行首一枚 88rpx 圆环：有进度写百分比，一次性只画灰圈；没有圆环就是一行倒数 -->
        <template #prefix>
          <view v-if="row.ring" class="lead-ring">
            <ProgressRing
              :compact="row.ring.compact"
              :label="ringLabelOf(row)"
              :ratio="row.ring.ratio"
              :size="88"
              :unit-text="'%'"
              :value-size="ringLabelOf(row).length > 2 ? 20 : 24"
            />
          </view>
          <view v-else-if="row.leadValue" class="lead">
            <text class="lead-value">{{ row.leadValue }}</text>
            <text v-if="row.leadUnit" class="lead-unit">{{ row.leadUnit }}</text>
          </view>
        </template>
      </wd-cell>
    </wd-cell-group>
  </view>
</template>

<script setup lang="ts">
/**
 * 一组行：组头 + 圆角卡 + 若干 wd-cell。
 * 标题 / 副行 / 状态值全走 wd-cell 自带的 title、label、value，只额外占一个 prefix 槽放行首数字或圆环。
 * 点击只抛 select，不把 to 交给 wd-cell：同一个行既要回调又要组件内跳转，会跳两次。
 */
import { computed } from 'vue'

import ProgressRing from '@/components/ProgressRing.vue'

export interface ListGroupItem {
  /** 唯一标识，v-for 的 key 与选中回调都用它 */
  key: string
  /** 标题 */
  title: string
  /** 副行说明，走 wd-cell 的 label，给了才占第二行 */
  meta?: string
  /** 行尾展示值 */
  value?: string
  /** 行首圆环：进度类给 0–1 的比例，中心自动写百分比；compact 只画圈不写字（一次性事项） */
  ring?: { compact?: boolean; label?: string; ratio: number }
  /** 行首大数字：倒数天数 */
  leadValue?: string
  /** 行首数字单位：天 */
  leadUnit?: string
  /** 行尾着色，只给逾期与临近两档 */
  tone?: 'overdue' | 'soon'
  /** 是否显示右侧箭头，默认跟随 to */
  link?: boolean
  /** 目标地址：只用来亮箭头，跳转由使用方在 select 里决定 */
  to?: string
}

// eslint-disable-next-line vue/define-props-destructuring -- 保持 props 响应性，避免依赖 Vue 3.5 解构编译
const props = defineProps<{
  /** 组头标题，不给就不出组头 */
  title?: string
  rows: ListGroupItem[]
}>()

const emit = defineEmits<{
  select: [row: ListGroupItem]
}>()

/** 空组不出 0，避免「一组零条」这种自相矛盾的组头 */
const count = computed(() => (props.rows.length > 0 ? String(props.rows.length) : ''))

/** 环心写整数百分比；100 会占满环内，字号在模板里按位数收一档 */
function ringLabelOf(row: ListGroupItem): string {
  return row.ring?.label ?? `${Math.round((row.ring?.ratio ?? 0) * 100)}`
}

/**
 * 行尾颜色：wd-cell 是虚拟节点组件，外部 class 落不到它的根节点上，
 * 只能走 custom-style 把变量塞进根节点，色值本身仍留在 scss 的 --tone-* 里。
 */
function toneStyleOf(row: ListGroupItem): string {
  return row.tone ? `--wot-cell-value-color: var(--tone-${row.tone})` : ''
}

function onSelect(row: ListGroupItem) {
  emit('select', row)
}
</script>

<style lang="scss" scoped>
.list-group {
  /* insert 自带 0 16px 外边距，卡面交给页面的左右内边距管，所以只留圆角不留边距 */
  --wot-cell-group-insert-margin: 0;
  /* 行尾两档状态色，色值只在这里出现；行内 style 只负责引用 */
  --tone-overdue: #{$tempo-red};
  --tone-soon: #{$tempo-amber};

  /* 行尾按内容收宽，标题区才不会被压窄到提前截断 */
  :deep(.wd-cell__right) {
    flex: none;
  }

  /* 标题与副行默认可换行；一组行要横平竖直，一律压成单行 */
  :deep(.wd-cell__title) {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* large 尺寸下 label 与 title 同为 32rpx，压一档才有主次 */
  :deep(.wd-cell__label) {
    overflow: hidden;
    font-size: 24rpx;
    line-height: 1.4;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* 行尾只是一句状态，别跟标题抢字号 */
  :deep(.wd-cell__value) {
    font-size: 28rpx;
    line-height: 1.35;
  }

  /* 圆环比数字占宽，右侧留白与数字位一致，标题起点才对得齐 */
  .lead-ring {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    margin-right: 24rpx;
  }

  /* 倒数都右对齐，竖着扫能对上 */
  .lead {
    display: flex;
    flex-shrink: 0;
    align-items: baseline;
    justify-content: flex-end;
    min-width: 72rpx;
    margin-right: 24rpx;

    &-value {
      color: $tempo-ink;
      font-size: 30rpx;
      font-weight: 600;
      line-height: 1.35;
      font-variant-numeric: tabular-nums;
    }

    &-unit {
      margin-left: 2rpx;
      color: $tempo-ink3;
      font-size: 20rpx;
      line-height: 1.35;
    }
  }
}
</style>
