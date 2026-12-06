/**
 * 应用配置：从环境变量读取，避免业务代码散落魔法值。
 *
 * 环境变量以 VITE_ 前缀暴露，见项目根目录 .env / .env.production。
 */
export const config = {
  /** 产品名 */
  appName: import.meta.env.VITE_APP_NAME || '时序',
  /** 标语 */
  appSlogan: import.meta.env.VITE_APP_SLOGAN || '让生活有序，让提醒恰时。',
  /** 标题 */
  appTitle: import.meta.env.VITE_APP_TITLE || 'Tempo',
  /** 简介 */
  appDesc: import.meta.env.VITE_APP_DESC || '',
  /** 源码仓库 */
  appRepo: import.meta.env.VITE_APP_REPO || '',
  /** 反馈建议（仓库 Issues） */
  appIssues: import.meta.env.VITE_APP_REPO ? `${import.meta.env.VITE_APP_REPO}/issues` : '',
  /** 版本号（与 package.json 对齐） */
  appVersion: import.meta.env.VITE_APP_VERSION || '0.1.0',
  /** 后端接口地址 */
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8080/api',
  /** 请求超时（毫秒） */
  timeout: Number(import.meta.env.VITE_API_TIMEOUT) || 10_000,
}
