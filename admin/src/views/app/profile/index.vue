<template>
  <div class="app-container">
    <el-card shadow="never">
      <div class="panel-head">
        <div class="panel-title">个人档案</div>
        <el-select
          v-model="userId"
          filterable
          remote
          clearable
          :remote-method="searchUsers"
          :loading="userLoading"
          placeholder="搜索 C 端用户昵称或 ID"
          style="width: 280px"
          @change="handleUserChange"
        >
          <el-option
            v-for="user in users"
            :key="user.userId"
            :label="`${user.nickname || '未命名'}（${user.userId}）`"
            :value="user.userId"
          />
        </el-select>
      </div>

      <el-empty v-if="!userId" description="先选择一个 C 端用户查看档案" :image-size="72" />

      <template v-else>
        <div v-loading="measureLoading" class="measure-board">
          <div v-for="item in measureItems" :key="item.key" class="measure-cell">
            <div class="measure-label">{{ item.label }}</div>
            <div class="measure-value">
              {{ measure[item.key] ?? '—'
              }}<span v-if="measure[item.key]" class="measure-unit">{{ item.unit }}</span>
            </div>
          </div>
        </div>

        <div class="archive-head">
          <div class="panel-title">档案物件（{{ total }}）</div>
          <el-input
            v-model="query.keyword"
            placeholder="搜索名称、类别或备注"
            clearable
            style="width: 240px"
            @keyup.enter="loadArchives"
            @clear="loadArchives"
          />
        </div>

        <el-table v-loading="archiveLoading" :data="archives">
          <el-table-column prop="title" label="名称" min-width="160" show-overflow-tooltip />
          <el-table-column prop="category" label="类别" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">{{ row.category || '—' }}</template>
          </el-table-column>
          <el-table-column prop="place" label="位置" min-width="120" show-overflow-tooltip>
            <template #default="{ row }">{{ row.place || '—' }}</template>
          </el-table-column>
          <el-table-column label="参数" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">{{ attrsOf(row) }}</template>
          </el-table-column>
          <el-table-column prop="note" label="备注" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">{{ row.note || '—' }}</template>
          </el-table-column>
          <el-table-column label="创建时间" width="170" align="center">
            <template #default="{ row }">{{ parseTime(row.createTime) }}</template>
          </el-table-column>
          <template #empty>
            <el-empty description="该用户还没有档案" :image-size="56" />
          </template>
        </el-table>

        <pagination
          v-show="total > 0"
          v-model:page="query.pageNum"
          v-model:limit="query.pageSize"
          :total="total"
          @pagination="loadArchives"
        />
      </template>
    </el-card>
  </div>
</template>

<script setup lang="ts" name="AppProfile">
import { getProfileMeasures, listProfileArchives } from '@/api/app/profile'
import { listAppUser } from '@/api/app/user'
import type { AppUser, ProfileArchive, ProfileArchiveQuery, ProfileMeasure } from '@/types'

const users = ref<AppUser[]>([])
const userLoading = ref(false)
const userId = ref<number>()

const measure = ref<ProfileMeasure>({})
const measureLoading = ref(false)

const archives = ref<ProfileArchive[]>([])
const archiveLoading = ref(false)
const total = ref(0)
const query = reactive<ProfileArchiveQuery>({ pageNum: 1, pageSize: 10, userId: 0, keyword: '' })

/** 单位跟 app 端表单一致：脚长按毫米，其余厘米 */
const measureItems = [
  { key: 'shoulder', label: '肩宽', unit: 'cm' },
  { key: 'chest', label: '胸围', unit: 'cm' },
  { key: 'waist', label: '腰围', unit: 'cm' },
  { key: 'hip', label: '臀围', unit: 'cm' },
  { key: 'thigh', label: '大腿围', unit: 'cm' },
  { key: 'foot', label: '脚长', unit: 'mm' },
  { key: 'height', label: '身高', unit: 'cm' },
  { key: 'weight', label: '体重', unit: 'kg' },
] as const

/** 参数是填写时的快照，按用户输入的原始顺序拼一串展示 */
function attrsOf(row: ProfileArchive): string {
  if (!row.attrs?.length) {
    return '—'
  }
  return row.attrs.map((attr) => `${attr.label} ${attr.value}`).join(' / ')
}

/** 纯数字按用户 ID 精确查，其余按昵称模糊查 */
async function searchUsers(keyword: string) {
  userLoading.value = true
  try {
    const key = keyword.trim()
    const numeric = /^\d+$/.test(key)
    const res = await listAppUser({
      pageNum: 1,
      pageSize: 20,
      userId: numeric ? Number(key) : undefined,
      nickname: numeric ? undefined : key || undefined,
    })
    users.value = res.rows ?? []
  } finally {
    userLoading.value = false
  }
}

async function loadMeasures() {
  if (!userId.value) {
    return
  }
  measureLoading.value = true
  try {
    measure.value = (await getProfileMeasures(userId.value)).data ?? {}
  } finally {
    measureLoading.value = false
  }
}

async function loadArchives() {
  if (!userId.value) {
    return
  }
  query.userId = userId.value
  archiveLoading.value = true
  try {
    const res = await listProfileArchives(query)
    archives.value = res.rows ?? []
    total.value = res.total ?? 0
  } finally {
    archiveLoading.value = false
  }
}

function handleUserChange(value?: number) {
  measure.value = {}
  archives.value = []
  total.value = 0
  query.pageNum = 1
  query.keyword = ''
  if (!value) {
    return
  }
  void loadMeasures()
  void loadArchives()
}

onMounted(() => {
  void searchUsers('')
})
</script>

<style scoped>
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.panel-title {
  font-weight: 500;
}

.measure-board {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.measure-cell {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}

.measure-label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.measure-value {
  margin-top: 4px;
  font-size: 20px;
}

.measure-unit {
  margin-left: 2px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.archive-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8px 0 12px;
}
</style>
