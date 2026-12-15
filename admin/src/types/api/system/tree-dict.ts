export interface TreeDictType {
  treeDictId?: number
  dictName: string
  dictType: string
  status: string
  remark?: string
}

export interface TreeDictData {
  treeDictCode?: number
  parentId: number
  dictSort: number
  dictLabel: string
  dictValue: string
  dictType: string
  status: string
  remark?: string
  children?: TreeDictData[]
}
