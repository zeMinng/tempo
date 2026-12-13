/** 账号密码登录表单 */
export interface AccountFormModel {
  target: string
  password: string
}

/** 带验证码的账号表单（注册、重置密码） */
export interface VerifyCodeFormModel {
  target: string
  code: string
  password: string
  confirmPassword: string
}
