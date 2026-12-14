/** 把类别名称拼成当前本地草稿使用的展示路径。 */
export function joinCategory(root: string, leaf: string): string {
  return [root, leaf].filter(Boolean).join(' › ')
}
