import request from '@/utils/request'
import type { AjaxResult } from '@/types'
import type { TreeDictData, TreeDictType } from '@/types/api/system/tree-dict'

export function listTreeDictTypes(): Promise<AjaxResult<TreeDictType[]>> {
  return request({ url: '/system/treeDict/types', method: 'get' })
}

export function getTreeDict(dictType: string): Promise<AjaxResult<TreeDictData[]>> {
  // The backend returns nested nodes with children, ready for tree tables/selectors.
  return request({ url: `/system/treeDict/tree/${dictType}`, method: 'get' })
}

export function addTreeDictType(data: TreeDictType): Promise<AjaxResult> {
  return request({ url: '/system/treeDict/type', method: 'post', data })
}

export function updateTreeDictType(data: TreeDictType): Promise<AjaxResult> {
  return request({ url: '/system/treeDict/type', method: 'put', data })
}

export function deleteTreeDictType(id: number): Promise<AjaxResult> {
  return request({ url: `/system/treeDict/type/${id}`, method: 'delete' })
}

export function addTreeDictNode(data: TreeDictData): Promise<AjaxResult> {
  return request({ url: '/system/treeDict/node', method: 'post', data })
}

export function updateTreeDictNode(data: TreeDictData): Promise<AjaxResult> {
  return request({ url: '/system/treeDict/node', method: 'put', data })
}

export function deleteTreeDictNode(id: number): Promise<AjaxResult> {
  return request({ url: `/system/treeDict/node/${id}`, method: 'delete' })
}
