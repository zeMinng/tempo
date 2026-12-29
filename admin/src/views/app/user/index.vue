<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="用户 ID" prop="userId">
        <el-input v-model="queryParams.userId" placeholder="请输入用户 ID" clearable style="width: 160px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="昵称" prop="nickname">
        <el-input v-model="queryParams.nickname" placeholder="请输入昵称" clearable style="width: 180px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="queryParams.phone" placeholder="请输入手机号" clearable style="width: 180px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="queryParams.email" placeholder="请输入邮箱" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 120px">
          <el-option label="正常" value="0" />
          <el-option label="停用" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="userList">
      <el-table-column label="用户 ID" prop="userId" width="100" align="center" />
      <el-table-column label="昵称" prop="nickname" min-width="140" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.nickname || '—' }}</template>
      </el-table-column>
      <el-table-column label="手机号" prop="phone" min-width="150" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.phone || '—' }}</template>
      </el-table-column>
      <el-table-column label="邮箱" prop="email" min-width="200" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.email || '—' }}</template>
      </el-table-column>
      <el-table-column label="登录方式" prop="loginMethods" width="160" align="center">
        <template #default="scope">{{ scope.row.loginMethods || '—' }}</template>
      </el-table-column>
      <el-table-column label="状态" prop="status" width="100" align="center">
        <template #default="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'info'">{{ scope.row.status === '0' ? '正常' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="最后登录时间" prop="lastLoginTime" width="180" align="center">
        <template #default="scope">{{ scope.row.lastLoginTime ? parseTime(scope.row.lastLoginTime) : '—' }}</template>
      </el-table-column>
      <el-table-column label="最近活跃" prop="lastActiveTime" width="180" align="center">
        <template #default="scope">{{ scope.row.lastActiveTime ? parseTime(scope.row.lastActiveTime) : '—' }}</template>
      </el-table-column>
      <el-table-column label="注册时间" prop="createTime" width="180" align="center">
        <template #default="scope">{{ parseTime(scope.row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="toggleStatus(scope.row)">{{ scope.row.status === '0' ? '停用' : '启用' }}</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row)" v-hasPermi="['app:user:remove']">删除用户</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
  </div>
</template>

<script setup lang="ts" name="AppUser">
import { listAppUser, updateAppUserStatus, deleteAppUser } from '@/api/app/user'
import type { AppUser, AppUserQuery } from '@/types'

const { proxy } = getCurrentInstance()!
const showSearch = ref(true)
const loading = ref(false)
const total = ref(0)
const userList = ref<AppUser[]>([])
const queryParams = ref<AppUserQuery>({ pageNum: 1, pageSize: 10, userId: undefined, nickname: undefined, phone: undefined, email: undefined, status: undefined })

function getList() {
  loading.value = true
  listAppUser(queryParams.value).then((response) => {
    userList.value = response.rows
    total.value = response.total
  }).finally(() => { loading.value = false })
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm('queryRef')
  handleQuery()
}

function toggleStatus(row: AppUser) {
  const status = row.status === '0' ? '1' : '0'
  const action = status === '1' ? '停用' : '启用'
  proxy.$modal.confirm(`确认${action} C端用户 ${row.userId}？`).then(() => {
    return updateAppUserStatus(row.userId, status)
  }).then(() => {
    proxy.$modal.msgSuccess(`${action}成功`)
    getList()
  }).catch(() => {})
}

function handleDelete(row: AppUser) {
  proxy.$modal.confirm(`确认删除 C端用户 ${row.nickname || row.userId}（ID: ${row.userId}）？其登录身份与微信绑定将一并清除，不可恢复。`).then(() => {
    return deleteAppUser(row.userId)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

getList()
</script>
