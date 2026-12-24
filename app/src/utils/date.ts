import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

/**
 * 全项目唯一的 dayjs 入口：语言包和插件都在这里 extend，
 * 页面直接 import 用原生 API（dayjs().format('YYYY-MM-DD') 之类），不用记额外方法名。
 */
export default dayjs
