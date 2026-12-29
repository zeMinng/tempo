<template>
  <view class="item-rows">
    <wd-cell-group insert size="large" border center>
      <wd-cell
        v-for="(item, index) in items"
        :key="item.key"
        :border="index > 0"
        is-link
        @click="onSelect(item)"
      >
        <!-- 行首一列「还有多久」：天数在上、口径在下，竖着扫能对齐 -->
        <template #prefix>
          <view class="lead" :class="{ 'is-alert': item.alert }">
            <text class="lead-value" :class="{ 'is-long': isLong(item.lead.value) }">
              {{ item.lead.value }}
            </text>
            <text class="lead-cap">{{ item.lead.cap }}</text>
          </view>
        </template>

        <template #title>
          <view class="row-title">{{ item.title }}</view>
          <view v-if="item.meta" class="row-label">{{ item.meta }}</view>
        </template>
      </wd-cell>
    </wd-cell-group>
  </view>
</template>

<script setup lang="ts">
/**
 * 清单行：整组一张卡，行就是 wd-cell，只额外占一个 prefix 槽放左列天数。
 * 卡片、行高、内距、分割线、点击态都交给 wd-cell / wd-cell-group，不自己画。
 * 组件只负责显示与抛事件，取数与跳转留给页面。
 */
export interface ItemRowLead {
  /** 左列主数字，如 5 / 今天 / — / 2/3 */
  value: string
  /** 数字下面那句口径词，说明这个数字是什么 */
  cap: string
}

export interface ItemRowItem {
  /** 唯一标识，v-for key 与回调都用它 */
  key: string
  /** 名称 */
  title: string
  /** 副行：类型 · 类别 · 位置 */
  meta?: string
  /** 左列 */
  lead: ItemRowLead
  /** 逾期一档：左列整列压红 */
  alert?: boolean
}

defineProps<{
  items: ItemRowItem[]
}>()

const emit = defineEmits<{
  select: [item: ItemRowItem]
}>()

/** 三个字符以上的读数（2/3、120）收一档字号，别把左列撑宽 */
function isLong(value: string): boolean {
  return value.trim().length > 2
}

function onSelect(item: ItemRowItem) {
  emit('select', item)
}
</script>

<style lang="scss" scoped>
.item-rows {
  /* 卡片左右直接贴页面留白，不再叠 group 自带的插入边距 */
  --wot-cell-group-insert-margin: 0;

  /* 行首一列「还有多久」：天数在上、口径在下，竖着扫能对齐 */
  .lead {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: flex-start;
    width: 96rpx;
    margin-right: 24rpx;

    &-value {
      color: $tempo-ink;
      font-size: 38rpx;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      line-height: 1.15;
      letter-spacing: -0.5rpx;

      /* 三个字符以上的读数（2/3、120）收一档字号，别把左列撑宽 */
      &.is-long {
        font-size: 26rpx;
        line-height: 1.5;
        letter-spacing: 0;
      }
    }

    &-cap {
      margin-top: 6rpx;
      color: $tempo-ink3;
      font-size: 20rpx;
      line-height: 1.2;
    }

    /* 逾期一档：天数与口径整列压红，口径再淡一档 */
    &.is-alert {
      .lead-value {
        color: $tempo-red;
      }

      .lead-cap {
        color: $tempo-red;
        opacity: 0.65;
      }
    }
  }

  /* 标题与副行在插槽里自渲染，节点归本组件，样式只在这里写一次 */
  .row-title {
    font-size: 30rpx;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 副行与左列口径同一档间距，两列小字的呼吸一致 */
  .row-label {
    margin-top: 6rpx;
    font-size: 24rpx;
    color: $tempo-ink2;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
