<template>
  <div class="app-container tempo-home">
    <!-- 顶部概览 -->
    <div class="home-header">
      <div class="home-greeting">
        <div class="greeting-meta">
          <span class="greeting-date">{{ todayLabel }}</span>
          <span class="env-badge">{{ envLabel }}</span>
        </div>
        <h1 class="greeting-title">你好，{{ userStore.nickName || userStore.name }}</h1>
        <p class="greeting-desc">{{ appDesc }}</p>
      </div>
      <div class="home-actions">
        <el-button
          v-if="canViewAppUsers"
          type="primary"
          @click="goTo('/app/appUser')"
        >
          C端用户管理
        </el-button>
        <el-button
          v-if="canViewTreeDict"
          plain
          @click="goTo('/system/dict-manage/treeDict')"
        >
          档案类别字典
        </el-button>
      </div>
    </div>

    <!-- 核心指标 -->
    <el-row :gutter="16" class="metric-row">
      <el-col v-for="item in metrics" :key="item.key" :xs="12" :sm="12" :md="6">
        <div
          class="paper-card metric-card"
          :class="{ clickable: item.enabled }"
          @click="item.enabled && goTo(item.path)"
        >
          <div class="metric-label">{{ item.label }}</div>
          <div class="metric-value">
            <span v-if="item.loading" class="metric-placeholder">...</span>
            <span v-else>{{ item.value ?? '—' }}</span>
          </div>
          <div class="metric-hint">{{ item.hint }}</div>
        </div>
      </el-col>
    </el-row>

    <!-- 主内容区 -->
    <el-row :gutter="16" class="content-row">
      <el-col :xs="24" :lg="15">
        <div class="paper-card panel-card">
          <div class="panel-head">
            <span class="panel-title">最近注册 C 端用户</span>
            <el-button
              v-if="canViewAppUsers"
              link
              type="primary"
              @click="goTo('/app/appUser')"
            >
              查看全部
            </el-button>
          </div>

          <el-table
            v-if="canViewAppUsers"
            v-loading="recentLoading"
            :data="recentUsers"
            size="default"
          >
            <el-table-column label="ID" prop="userId" width="76" align="center" />
            <el-table-column label="昵称" prop="nickname" min-width="120" show-overflow-tooltip>
              <template #default="{ row }">{{ row.nickname || '未设置昵称' }}</template>
            </el-table-column>
            <el-table-column label="手机号 / 邮箱" min-width="180" show-overflow-tooltip>
              <template #default="{ row }">{{ row.phone || row.email || '—' }}</template>
            </el-table-column>
            <el-table-column label="登录方式" prop="loginMethods" width="120" align="center">
              <template #default="{ row }">{{ row.loginMethods || '—' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="84" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small">
                  {{ row.status === '0' ? '正常' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="注册时间" width="160" align="center">
              <template #default="{ row }">{{ parseTime(row.createTime) }}</template>
            </el-table-column>
            <template #empty>
              <div class="table-empty">暂无 C 端用户数据</div>
            </template>
          </el-table>
          <div v-else class="table-empty">当前账号无 C 端用户查看权限</div>
        </div>
      </el-col>

      <el-col :xs="24" :lg="9">
        <div class="paper-card panel-card">
          <div class="panel-head">
            <span class="panel-title">常用入口</span>
          </div>
          <div class="shortcut-list">
            <button
              v-for="entry in availableShortcuts"
              :key="entry.path"
              type="button"
              class="shortcut-item"
              @click="goTo(entry.path)"
            >
              <div class="shortcut-main">
                <span class="shortcut-name">{{ entry.title }}</span>
                <span class="shortcut-desc">{{ entry.desc }}</span>
              </div>
              <span class="shortcut-arrow" aria-hidden="true">→</span>
            </button>
            <div v-if="availableShortcuts.length === 0" class="table-empty">暂无可用快捷入口</div>
          </div>
        </div>

        <div class="paper-card panel-card info-card">
          <div class="panel-head">
            <span class="panel-title">档案字典维护约定</span>
          </div>
          <div class="dict-guide">
            <div class="dict-row">
              <span class="dict-key mono">tempo_profile_category</span>
              <span class="dict-val">两级档案类别树（系统管理 → 树形字典）</span>
            </div>
            <div class="dict-row">
              <span class="dict-key mono">tempo_profile_place</span>
              <span class="dict-val">档案存放位置选项（系统管理 → 字典管理）</span>
            </div>
            <div class="dict-row">
              <span class="dict-key mono">tempo_profile_template</span>
              <span class="dict-val">参数模板及字段（系统管理 → 字典管理）</span>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts" name="Index">
import { useRouter } from 'vue-router'
import auth from '@/plugins/auth'
import useUserStore from '@/store/modules/user'
import { listAppUser } from '@/api/app/user'
import { listTreeDictTypes } from '@/api/system/tree-dict'
import { listType } from '@/api/system/dict/type'
import { listUser } from '@/api/system/user'
import { parseTime } from '@/utils/ruoyi'
import type { AppUser } from '@/types'

interface MetricCard {
  key: string
  label: string
  value: number | null
  hint: string
  path: string
  enabled: boolean
  loading: boolean
}

const router = useRouter()
const userStore = useUserStore()

const appDesc = import.meta.env.VITE_APP_DESC || '轻量生活周期与到期台账提醒工具运营控制台。'
const envMap: Record<string, string> = {
  development: '开发环境',
  staging: '预发布',
  production: '生产环境'
}
const envLabel = envMap[import.meta.env.VITE_APP_ENV] || import.meta.env.VITE_APP_ENV || '运行中'

const todayLabel = computed(() => {
  const now = new Date()
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${now.getMonth() + 1}月${now.getDate()}日 · ${days[now.getDay()]}`
})

const canViewAppUsers = computed(() => auth.hasPermi('app:user:list'))
const canViewTreeDict = computed(() => auth.hasPermi('system:treeDict:list'))
const canViewDict = computed(() => auth.hasPermi('system:dict:list'))
const canViewSysUsers = computed(() => auth.hasPermi('system:user:list'))

const recentLoading = ref(false)
const recentUsers = ref<AppUser[]>([])

const metrics = ref<MetricCard[]>([
  {
    key: 'appUser',
    label: 'C 端用户',
    value: null,
    hint: 'Tempo 小程序 / H5 注册账号',
    path: '/app/appUser',
    enabled: false,
    loading: false
  },
  {
    key: 'treeDict',
    label: '树形字典类型',
    value: null,
    hint: '档案类别等层级字典',
    path: '/system/dict-manage/treeDict',
    enabled: false,
    loading: false
  },
  {
    key: 'dict',
    label: '普通字典类型',
    value: null,
    hint: '位置、参数模板与系统枚举',
    path: '/system/dict-manage/dict',
    enabled: false,
    loading: false
  },
  {
    key: 'sysUser',
    label: '后台管理员',
    value: null,
    hint: '运营后台操作账号',
    path: '/system/user',
    enabled: false,
    loading: false
  }
])

const shortcuts = [
  { title: 'C 端用户', desc: '查询用户、启用/停用与身份清理', path: '/app/appUser', perm: 'app:user:list' },
  { title: '树形字典', desc: '维护档案类别树及节点编码', path: '/system/dict-manage/treeDict', perm: 'system:treeDict:list' },
  { title: '普通字典', desc: '维护存放位置、参数模板与系统枚举', path: '/system/dict-manage/dict', perm: 'system:dict:list' },
  { title: '定时任务', desc: '管理 Quartz 调度任务与执行状态', path: '/monitor/job', perm: 'monitor:job:list' },
  { title: '操作日志', desc: '审计后台配置修改与管理操作', path: '/monitor/operlog', perm: 'monitor:operlog:list' },
  { title: '服务监控', desc: '查看 JVM 与宿主机运行指标', path: '/monitor/server', perm: 'monitor:server:list' }
]

const availableShortcuts = computed(() => shortcuts.filter((item) => auth.hasPermi(item.perm)))

function goTo(path: string): void {
  router.push(path)
}

function loadOverview(): void {
  const appMetric = metrics.value[0]
  if (canViewAppUsers.value) {
    appMetric.enabled = true
    appMetric.loading = true
    recentLoading.value = true
    listAppUser({ pageNum: 1, pageSize: 5 })
      .then((res) => {
        appMetric.value = res.total ?? 0
        recentUsers.value = res.rows || []
      })
      .catch(() => {})
      .finally(() => {
        appMetric.loading = false
        recentLoading.value = false
      })
  }

  const treeMetric = metrics.value[1]
  if (canViewTreeDict.value) {
    treeMetric.enabled = true
    treeMetric.loading = true
    listTreeDictTypes()
      .then((res) => {
        treeMetric.value = Array.isArray(res.data) ? res.data.length : 0
      })
      .catch(() => {})
      .finally(() => {
        treeMetric.loading = false
      })
  }

  const dictMetric = metrics.value[2]
  if (canViewDict.value) {
    dictMetric.enabled = true
    dictMetric.loading = true
    listType({ pageNum: 1, pageSize: 1 })
      .then((res) => {
        dictMetric.value = res.total ?? 0
      })
      .catch(() => {})
      .finally(() => {
        dictMetric.loading = false
      })
  }

  const sysUserMetric = metrics.value[3]
  if (canViewSysUsers.value) {
    sysUserMetric.enabled = true
    sysUserMetric.loading = true
    listUser({ pageNum: 1, pageSize: 1 })
      .then((res) => {
        sysUserMetric.value = res.total ?? 0
      })
      .catch(() => {})
      .finally(() => {
        sysUserMetric.loading = false
      })
  }
}

onMounted(() => {
  loadOverview()
})
</script>

<style scoped lang="scss">
.tempo-home {
  padding: 20px;
}

.paper-card {
  background: var(--tempo-panel, #ffffff);
  border: 1px solid var(--tempo-line, #ececea);
  border-radius: 8px;
}

.home-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  margin-bottom: 16px;
  background: var(--tempo-panel, #ffffff);
  border: 1px solid var(--tempo-line, #ececea);
  border-radius: 8px;
}

.greeting-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.greeting-date {
  color: var(--tempo-ink3, #9a9a97);
  font-size: 13px;
}

.env-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid var(--tempo-line2, #e2e2df);
  background: #fafaf9;
  color: var(--tempo-ink2, #5c5c5a);
  font-size: 12px;
  line-height: 1.4;
}

.greeting-title {
  margin: 0;
  color: var(--tempo-ink, #171717);
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
}

.greeting-desc {
  margin: 6px 0 0;
  color: var(--tempo-ink2, #5c5c5a);
  font-size: 13px;
  line-height: 1.5;
}

.home-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.metric-row {
  margin-bottom: 0;

  .el-col {
    margin-bottom: 16px;
  }
}

.metric-card {
  padding: 18px 20px;
  transition: border-color 0.15s ease;

  &.clickable {
    cursor: pointer;

    &:hover {
      border-color: var(--tempo-ink3, #9a9a97);
    }
  }
}

.metric-label {
  color: var(--tempo-ink3, #9a9a97);
  font-size: 13px;
  line-height: 1.4;
}

.metric-value {
  margin: 8px 0 6px;
  color: var(--tempo-ink, #171717);
  font-size: 28px;
  font-weight: 600;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
}

.metric-placeholder {
  color: var(--tempo-ink3, #9a9a97);
}

.metric-hint {
  color: var(--tempo-ink2, #5c5c5a);
  font-size: 12px;
  line-height: 1.4;
}

.content-row {
  .el-col {
    margin-bottom: 16px;
  }
}

.panel-card {
  padding: 18px 20px;
}

.info-card {
  margin-top: 16px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.panel-title {
  color: var(--tempo-ink, #171717);
  font-size: 15px;
  font-weight: 600;
}

.table-empty {
  padding: 36px 0;
  text-align: center;
  color: var(--tempo-ink3, #9a9a97);
  font-size: 13px;
}

.shortcut-list {
  display: flex;
  flex-direction: column;
}

.shortcut-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 12px 10px;
  border: none;
  border-bottom: 1px solid var(--tempo-line, #ececea);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: #fafaf9;

    .shortcut-arrow {
      transform: translateX(2px);
      color: var(--tempo-ink, #171717);
    }
  }
}

.shortcut-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.shortcut-name {
  color: var(--tempo-ink, #171717);
  font-size: 14px;
  font-weight: 500;
}

.shortcut-desc {
  color: var(--tempo-ink3, #9a9a97);
  font-size: 12px;
}

.shortcut-arrow {
  flex-shrink: 0;
  color: var(--tempo-ink3, #9a9a97);
  font-size: 14px;
  transition: transform 0.15s ease, color 0.15s ease;
}

.dict-guide {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dict-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--tempo-line, #ececea);

  &:last-child {
    padding-bottom: 0;
    border-bottom: none;
  }
}

.dict-key {
  color: var(--tempo-ink, #171717);
  font-size: 12px;
  font-weight: 500;
}

.dict-val {
  color: var(--tempo-ink2, #5c5c5a);
  font-size: 12px;
  line-height: 1.5;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

html.dark {
  .paper-card,
  .home-header {
    background: var(--el-bg-color-overlay);
    border-color: var(--el-border-color);
  }

  .env-badge {
    background: var(--el-bg-color);
    border-color: var(--el-border-color);
    color: var(--el-text-color-secondary);
  }

  .greeting-title,
  .metric-value,
  .panel-title,
  .shortcut-name,
  .dict-key {
    color: var(--el-text-color-primary);
  }

  .greeting-desc,
  .metric-hint,
  .dict-val {
    color: var(--el-text-color-secondary);
  }

  .shortcut-item {
    border-bottom-color: var(--el-border-color);

    &:hover {
      background: rgba(255, 255, 255, 0.04);

      .shortcut-arrow {
        color: var(--el-text-color-primary);
      }
    }
  }

  .dict-row {
    border-bottom-color: var(--el-border-color);
  }
}
</style>
