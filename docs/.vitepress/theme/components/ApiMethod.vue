<script setup lang="ts">
/** 总览表格里的方法标记，只用颜色与等宽字，不加底色：<ApiMethod m="GET" /> */
defineProps<{ m: 'GET' | 'POST' | 'PUT' | 'DELETE' }>()
</script>

<template>
  <span class="api-chip" :class="`api-chip--${m.toLowerCase()}`">{{ m }}</span>
</template>

<style scoped>
.api-chip {
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: var(--api-m);
  white-space: nowrap;
}
</style>
