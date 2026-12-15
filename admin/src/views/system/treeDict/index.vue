<template>
  <div class="app-container tree-dict-page">
    <el-row :gutter="16">
      <el-col :span="6">
        <el-card shadow="never" class="type-card">
          <template #header>
            <div class="card-header">
              <span>树形字典类型</span>
              <el-button v-hasPermi="['system:treeDict:add']" type="primary" plain size="small" icon="Plus" @click="openTypeCreate">新增</el-button>
            </div>
          </template>

          <el-input v-model="keyword" class="type-search" size="small" placeholder="搜索名称或类型编码" clearable prefix-icon="Search" />

          <el-table
            v-loading="typeLoading"
            :data="filteredTypes"
            row-key="treeDictId"
            highlight-current-row
            :current-row-key="selectedType?.treeDictId"
            max-height="calc(100vh - 300px)"
            @row-click="selectType"
          >
            <el-table-column label="名称" min-width="100" show-overflow-tooltip>
              <template #default="{ row }">
                <span>{{ row.dictName }}</span>
                <el-tag v-if="row.status === '1'" class="node-tag" type="info" size="small">停用</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="76" align="right">
              <template #default="{ row }">
                <el-button v-hasPermi="['system:treeDict:edit']" link type="primary" icon="Edit" title="编辑" @click.stop="openTypeEdit(row)" />
                <el-button v-hasPermi="['system:treeDict:remove']" link type="danger" icon="Delete" title="删除" @click.stop="removeType(row)" />
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无字典类型，先新增一个" :image-size="56" />
            </template>
          </el-table>

          <div v-if="selectedType" class="type-meta">
            <div>类型编码：<span class="mono">{{ selectedType.dictType }}</span></div>
            <div>节点数量：{{ flatNodes.length }}</div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="18">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <span class="node-title">
                {{ selectedType?.dictName || '请先在左侧选择字典类型' }}
                <el-tag v-if="selectedType" class="node-tag" size="small" type="info">{{ selectedType.dictType }}</el-tag>
              </span>
              <div v-if="selectedType">
                <el-button type="primary" link icon="Refresh" :loading="nodeLoading" @click="loadNodes">刷新</el-button>
                <el-button v-hasPermi="['system:treeDict:add']" type="primary" plain size="small" icon="Plus" @click="openNodeCreate()">新增根节点</el-button>
              </div>
            </div>
          </template>

          <el-table v-loading="nodeLoading" :data="treeData" row-key="treeDictCode" default-expand-all :tree-props="{ children: 'children' }">
            <el-table-column prop="dictLabel" label="节点名称" min-width="180" show-overflow-tooltip />
            <el-table-column prop="dictValue" label="节点编码" min-width="180" show-overflow-tooltip>
              <template #default="{ row }"><span class="mono">{{ row.dictValue }}</span></template>
            </el-table-column>
            <el-table-column prop="dictSort" label="排序" width="80" align="center" />
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }"><dict-tag :options="sys_normal_disable" :value="row.status" /></template>
            </el-table-column>
            <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
            <el-table-column label="操作" width="200" align="center">
              <template #default="{ row }">
                <el-button v-hasPermi="['system:treeDict:add']" link type="primary" @click="openNodeCreate(row.treeDictCode)">加子项</el-button>
                <el-button v-hasPermi="['system:treeDict:edit']" link type="primary" @click="openNodeEdit(row)">修改</el-button>
                <el-button v-hasPermi="['system:treeDict:remove']" link type="danger" @click="removeNode(row)">删除</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty :description="selectedType ? '该字典还没有节点' : '请先选择字典类型'" :image-size="56" />
            </template>
          </el-table>

          <div class="tips">
            节点编码与字典类型创建后不可修改；停用后 C 端不再下发该节点，已引用编码的数据仍可正常展示，因此请停用而不是删除。
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="typeOpen" :title="typeForm.treeDictId ? '修改树形字典类型' : '新增树形字典类型'" width="520px" append-to-body :close-on-click-modal="false">
      <el-form ref="typeFormRef" :model="typeForm" :rules="typeRules" label-width="90px">
        <el-form-item label="字典名称" prop="dictName">
          <el-input v-model="typeForm.dictName" maxlength="100" placeholder="如：档案类别" />
        </el-form-item>
        <el-form-item label="字典类型" prop="dictType">
          <el-input v-model="typeForm.dictType" :disabled="!!typeForm.treeDictId" maxlength="100" placeholder="如：tempo_profile_category" />
          <div v-if="typeForm.treeDictId" class="form-tip">类型编码创建后不可修改</div>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="typeForm.status">
            <el-radio value="0">正常</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="typeForm.remark" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" :loading="typeSubmitting" @click="submitType">确定</el-button>
        <el-button @click="typeOpen = false">取消</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="nodeOpen" :title="nodeForm.treeDictCode ? '修改树形字典节点' : '新增树形字典节点'" width="560px" append-to-body :close-on-click-modal="false">
      <el-form ref="nodeFormRef" :model="nodeForm" :rules="nodeRules" label-width="90px">
        <el-form-item label="上级节点" prop="parentId">
          <el-tree-select
            v-model="nodeForm.parentId"
            :data="parentOptions"
            node-key="treeDictCode"
            :props="{ label: 'dictLabel', value: 'treeDictCode', children: 'children' }"
            :render-after-expand="false"
            default-expand-all
            check-strictly
            clearable
            placeholder="不选则为根节点"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="节点名称" prop="dictLabel">
          <el-input v-model="nodeForm.dictLabel" maxlength="100" />
        </el-form-item>
        <el-form-item label="节点编码" prop="dictValue">
          <el-input v-model="nodeForm.dictValue" :disabled="!!nodeForm.treeDictCode" maxlength="100" placeholder="小写字母、数字、下划线" />
          <div v-if="nodeForm.treeDictCode" class="form-tip">节点编码创建后不可修改</div>
        </el-form-item>
        <el-form-item label="显示排序" prop="dictSort">
          <el-input-number v-model="nodeForm.dictSort" :min="0" :max="9999" controls-position="right" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="nodeForm.status">
            <el-radio value="0">正常</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="nodeForm.remark" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" :loading="nodeSubmitting" @click="submitNode">确定</el-button>
        <el-button @click="nodeOpen = false">取消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="TreeDict">
import { ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { addTreeDictNode, addTreeDictType, deleteTreeDictNode, deleteTreeDictType, getTreeDict, listTreeDictTypes, updateTreeDictNode, updateTreeDictType } from '@/api/system/tree-dict'
import type { TreeDictData, TreeDictType } from '@/types/api/system/tree-dict'

const { proxy } = getCurrentInstance()!
const { sys_normal_disable } = proxy.useDict('sys_normal_disable')

/** 与后端一致：小写字母开头，只允许小写字母、数字和下划线 */
const CODE_PATTERN = /^[a-z][a-z0-9_]{0,99}$/

const types = ref<TreeDictType[]>([])
const selectedType = ref<TreeDictType>()
const keyword = ref('')
const flatNodes = ref<TreeDictData[]>([])
const typeLoading = ref(false)
const nodeLoading = ref(false)
const typeSubmitting = ref(false)
const nodeSubmitting = ref(false)
const typeOpen = ref(false)
const nodeOpen = ref(false)
const typeFormRef = ref<FormInstance>()
const nodeFormRef = ref<FormInstance>()

const typeForm = reactive<TreeDictType>(emptyTypeForm())
const nodeForm = reactive<TreeDictData>(emptyNodeForm())

const typeRules: FormRules = {
  dictName: [
    { required: true, message: '请输入字典名称', trigger: 'blur' },
    { max: 100, message: '字典名称不能超过 100 个字符', trigger: 'blur' },
  ],
  dictType: [
    { required: true, message: '请输入字典类型', trigger: 'blur' },
    { pattern: CODE_PATTERN, message: '仅小写字母、数字和下划线，且以小写字母开头', trigger: 'blur' },
  ],
}

const nodeRules: FormRules = {
  dictLabel: [
    { required: true, message: '请输入节点名称', trigger: 'blur' },
    { max: 100, message: '节点名称不能超过 100 个字符', trigger: 'blur' },
  ],
  dictValue: [
    { required: true, message: '请输入节点编码', trigger: 'blur' },
    { pattern: CODE_PATTERN, message: '仅小写字母、数字和下划线，且以小写字母开头', trigger: 'blur' },
  ],
  dictSort: [{ required: true, message: '请输入显示排序', trigger: 'change' }],
}

const filteredTypes = computed(() => {
  const key = keyword.value.trim().toLowerCase()
  if (!key) return types.value
  return types.value.filter((item) => item.dictName.toLowerCase().includes(key) || item.dictType.toLowerCase().includes(key))
})

/** 平铺节点按 parentId 组装成树；排序在后端 order by 之外再按 sort 保证展示顺序 */
const treeData = computed(() => {
  const map = new Map<number, TreeDictData>()
  flatNodes.value.forEach((item) => {
    if (item.treeDictCode) map.set(item.treeDictCode, { ...item, children: [] })
  })
  const roots: TreeDictData[] = []
  map.forEach((item) => {
    const parent = item.parentId ? map.get(item.parentId) : undefined
    if (parent) parent.children!.push(item)
    else roots.push(item)
  })
  const sortTree = (nodes: TreeDictData[]) => {
    nodes.sort((a, b) => (a.dictSort ?? 0) - (b.dictSort ?? 0) || (a.treeDictCode ?? 0) - (b.treeDictCode ?? 0))
    nodes.forEach((node) => sortTree(node.children ?? []))
  }
  sortTree(roots)
  return roots
})

/** 上级节点候选：排除自身及其子孙，避免把节点挂到自己的子树下 */
const parentOptions = computed(() => {
  const omit = nodeForm.treeDictCode
  if (!omit) return treeData.value
  const prune = (nodes: TreeDictData[]): TreeDictData[] =>
    nodes.filter((node) => node.treeDictCode !== omit).map((node) => ({ ...node, children: prune(node.children ?? []) }))
  return prune(treeData.value)
})

function emptyTypeForm(): TreeDictType {
  return { treeDictId: undefined, dictName: '', dictType: '', status: '0', remark: '' }
}

function emptyNodeForm(): TreeDictData {
  return { treeDictCode: undefined, parentId: 0, dictSort: 1, dictLabel: '', dictValue: '', dictType: '', status: '0', remark: '' }
}

/** 新节点排到同层末尾，不用手工改数字 */
function nextSort(parentId: number): number {
  const siblings = flatNodes.value.filter((item) => (item.parentId ?? 0) === parentId)
  if (!siblings.length) return 1
  return Math.max(...siblings.map((item) => Number(item.dictSort) || 0)) + 1
}

async function loadTypes() {
  typeLoading.value = true
  try {
    const res = await listTreeDictTypes()
    types.value = res.data ?? []
    const current = selectedType.value
    selectedType.value = current ? types.value.find((item) => item.treeDictId === current.treeDictId) : types.value[0]
    await loadNodes()
  } finally {
    typeLoading.value = false
  }
}

async function loadNodes() {
  flatNodes.value = []
  if (!selectedType.value) return
  nodeLoading.value = true
  try {
    flatNodes.value = (await getTreeDict(selectedType.value.dictType)).data ?? []
  } finally {
    nodeLoading.value = false
  }
}

function selectType(row: TreeDictType) {
  if (selectedType.value?.treeDictId === row.treeDictId) return
  selectedType.value = row
  void loadNodes()
}

function openTypeCreate() {
  Object.assign(typeForm, emptyTypeForm())
  typeOpen.value = true
  nextTick(() => typeFormRef.value?.clearValidate())
}

function openTypeEdit(row: TreeDictType) {
  Object.assign(typeForm, emptyTypeForm(), row)
  typeOpen.value = true
  nextTick(() => typeFormRef.value?.clearValidate())
}

async function submitType() {
  if (typeSubmitting.value) return
  try {
    await typeFormRef.value?.validate()
  } catch {
    return
  }
  const payload: TreeDictType = {
    dictName: typeForm.dictName.trim(),
    dictType: typeForm.dictType.trim(),
    status: typeForm.status,
    remark: typeForm.remark,
  }
  typeSubmitting.value = true
  try {
    if (typeForm.treeDictId) await updateTreeDictType({ ...payload, treeDictId: typeForm.treeDictId })
    else await addTreeDictType(payload)
    proxy.$modal.msgSuccess('保存成功')
    typeOpen.value = false
    await loadTypes()
  } finally {
    typeSubmitting.value = false
  }
}

async function removeType(row: TreeDictType) {
  if (selectedType.value?.treeDictId === row.treeDictId && flatNodes.value.length) {
    proxy.$modal.msgWarning(`该字典下还有 ${flatNodes.value.length} 个节点，请先删除节点`)
    return
  }
  if (!(await confirmAction(`确认删除树形字典“${row.dictName}”吗？`))) return
  await deleteTreeDictType(row.treeDictId!)
  if (selectedType.value?.treeDictId === row.treeDictId) selectedType.value = undefined
  proxy.$modal.msgSuccess('删除成功')
  await loadTypes()
}

function openNodeCreate(parentId = 0) {
  Object.assign(nodeForm, emptyNodeForm(), { parentId, dictSort: nextSort(parentId) })
  nodeOpen.value = true
  nextTick(() => nodeFormRef.value?.clearValidate())
}

function openNodeEdit(row: TreeDictData) {
  Object.assign(nodeForm, emptyNodeForm(), {
    treeDictCode: row.treeDictCode,
    parentId: row.parentId ?? 0,
    dictSort: Number(row.dictSort) || 0,
    dictLabel: row.dictLabel,
    dictValue: row.dictValue,
    status: row.status,
    remark: row.remark ?? '',
  })
  nodeOpen.value = true
  nextTick(() => nodeFormRef.value?.clearValidate())
}

async function submitNode() {
  if (nodeSubmitting.value) return
  try {
    await nodeFormRef.value?.validate()
  } catch {
    return
  }
  const payload: TreeDictData = {
    parentId: nodeForm.parentId ?? 0,
    dictSort: nodeForm.dictSort,
    dictLabel: nodeForm.dictLabel.trim(),
    dictValue: nodeForm.dictValue.trim(),
    dictType: selectedType.value!.dictType,
    status: nodeForm.status,
    remark: nodeForm.remark,
  }
  nodeSubmitting.value = true
  try {
    if (nodeForm.treeDictCode) await updateTreeDictNode({ ...payload, treeDictCode: nodeForm.treeDictCode })
    else await addTreeDictNode(payload)
    proxy.$modal.msgSuccess('保存成功')
    nodeOpen.value = false
    await loadNodes()
  } finally {
    nodeSubmitting.value = false
  }
}

async function removeNode(row: TreeDictData) {
  if (row.children?.length) {
    proxy.$modal.msgWarning(`“${row.dictLabel}”下还有 ${row.children.length} 个子节点，请先删除子节点`)
    return
  }
  if (!(await confirmAction(`确认删除节点“${row.dictLabel}”吗？`))) return
  await deleteTreeDictNode(row.treeDictCode!)
  proxy.$modal.msgSuccess('删除成功')
  await loadNodes()
}

/** 取消不算异常，直接返回 false */
async function confirmAction(message: string): Promise<boolean> {
  try {
    await ElMessageBox.confirm(message, '提示', { type: 'warning' })
    return true
  } catch {
    return false
  }
}

onMounted(() => {
  void loadTypes()
})
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.node-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.node-tag {
  margin-left: 6px;
}

.type-search {
  margin-bottom: 10px;
}

.type-meta {
  margin-top: 12px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.8;
}

.mono {
  font-family: var(--el-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
}

.form-tip {
  margin-top: 2px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.5;
}

.tips {
  margin-top: 12px;
  padding: 8px 12px;
  border-radius: 4px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.6;
}
</style>
