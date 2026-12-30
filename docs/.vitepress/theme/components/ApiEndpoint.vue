<script setup lang="ts">
/**
 * 接口头：深色铭牌。左侧方法、中间等宽路径、右侧鉴权与限流，路径点击即复制。
 * 用法：<ApiEndpoint method="GET" path="/app/supplies" />
 * 选项：auth="anon" 匿名，rate="10 次 / 小时" 限流，note="补充说明"。
 */
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    method: 'GET' | 'POST' | 'PUT' | 'DELETE'
    path: string
    auth?: 'login' | 'anon'
    rate?: string
    note?: string
  }>(),
  { auth: 'login', rate: '', note: '' },
)

const isAnon = computed(() => props.auth === 'anon')
const meta = computed(() => {
  const auth = isAnon.value ? '匿名' : '需登录'
  return props.rate && props.rate !== '无' ? `${auth} · ${props.rate}` : `${auth} · 无限流`
})

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText(props.path)
    copied.value = true
    clearTimeout(timer)
    timer = setTimeout(() => (copied.value = false), 1400)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="api-endpoint" :class="`api-endpoint--${method.toLowerCase()}`">
    <div class="api-endpoint__plate">
      <span class="api-endpoint__method">{{ method }}</span>
      <button class="api-endpoint__path" type="button" @click="copy">
        <span class="api-endpoint__text">{{ path }}</span>
        <span class="api-endpoint__copy" :class="{ 'is-done': copied }">
          {{ copied ? '已复制' : '复制' }}
        </span>
      </button>
      <span class="api-endpoint__meta">{{ meta }}</span>
    </div>
    <p v-if="note" class="api-endpoint__note">{{ note }}</p>
  </div>
</template>

<style scoped>
.api-endpoint {
  --plate: #16171d;
  --plate-edge: transparent;
  margin: 8px 0 20px;
}

.dark:not([data-theme]) .api-endpoint,
[data-theme='dark'] .api-endpoint {
  --plate: #241d38;
  --plate-edge: #3d3257;
}

.api-endpoint__plate {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 16px;
  padding: 11px 15px;
  border: 1px solid var(--plate-edge);
  border-radius: 9px;
  background: var(--plate);
  transition: background-color 0.2s ease;
}

.api-endpoint__plate:hover {
  background: color-mix(in srgb, #ffffff 7%, var(--plate));
}

.api-endpoint__method {
  flex: none;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.1em;
}

.api-endpoint--get .api-endpoint__method {
  color: #22ff73;
}

.api-endpoint--post .api-endpoint__method {
  color: #b39aff;
}

.api-endpoint--put .api-endpoint__method {
  color: #32f3e9;
}

.api-endpoint--delete .api-endpoint__method {
  color: #ff7a45;
}

.api-endpoint__path {
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  text-align: left;
}

.api-endpoint__text {
  font-family: var(--vp-font-family-mono);
  font-size: 14.5px;
  line-height: 1.5;
  color: #ffffff;
  word-break: break-all;
}

.api-endpoint__path:hover .api-endpoint__text {
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
  text-decoration-color: color-mix(in srgb, #ffffff 40%, transparent);
}

.api-endpoint__copy {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  opacity: 0;
  transition: opacity 0.15s ease;
}

.api-endpoint__path:hover .api-endpoint__copy,
.api-endpoint__copy.is-done {
  opacity: 1;
}

.api-endpoint__meta {
  flex: none;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.62);
  white-space: nowrap;
}

.api-endpoint__note {
  margin: 6px 0 0;
  padding-left: 2px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
</style>
