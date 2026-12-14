/**
 * 账号表单（登录、注册、重置密码）的校验问题收集器。
 * 结构与 wot-design-uni 的 FormSchema.validate 返回值保持一致。
 */
export interface FormIssue {
  path: string[]
  message: string
}

/** 确认密码对应的字段名，固定约定 */
const CONFIRM_FIELD = 'confirmPassword'

/**
 * 创建一次表单校验的问题收集器。
 * 泛型传入表单模型后，`required` 的字段名写错会直接被 TypeScript 拦下。
 * 用法：`const form = createIssueCollector<AccountFormModel>()` → `return form.issues`
 */
export function createIssueCollector<TModel>() {
  const issues: FormIssue[] = []

  /** 必填项为空（含纯空格）时收集一条问题 */
  function required(field: keyof TModel & string, value: unknown, message: string) {
    if (!String(value ?? '').trim()) issues.push({ path: [field], message })
  }

  /** 确认密码：先校验非空，再校验与密码一致 */
  function confirm(
    password: unknown,
    confirmValue: unknown,
    messages: { empty: string; mismatch: string },
  ) {
    const input = String(confirmValue ?? '').trim()
    if (!input) {
      issues.push({ path: [CONFIRM_FIELD], message: messages.empty })
      return
    }
    if (String(password) !== input) {
      issues.push({ path: [CONFIRM_FIELD], message: messages.mismatch })
    }
  }

  /** 数值区间：留空视为不填、不报错；填了就必须落在 [min, max] 内 */
  function range(
    field: keyof TModel & string,
    value: unknown,
    rule: { min: number; max: number; message: string },
  ) {
    const input = String(value ?? '').trim()
    if (!input) return
    const num = Number(input)
    if (!Number.isFinite(num) || num < rule.min || num > rule.max) {
      issues.push({ path: [field], message: rule.message })
    }
  }

  return { required, confirm, range, issues }
}
