import { defineConfig } from 'vitepress'
import { extendConfig } from '@voidzero-dev/vitepress-theme/config'
import { i18n } from './locales/i18n.ts'
import nav from './router/nav.ts'
import sidebar from './router/index.ts'

const AUTHOR_NAME = 'zeMinng'

const config = defineConfig({
  title: 'Tempo',
  description: 'Tempo · 时序 —— 轻量生活周期管理与到期提醒工具的项目文档。',
  lang: 'zh-CN',
  locales: i18n,
  // 站点是纯深色品牌页，锁定外观，避免文档页与首页一深一浅
  appearance: false,
  cleanUrls: true,
  lastUpdated: true,
  // 站点根目录即 docs/；README、三端源码不参与构建
  srcExclude: ['node_modules/**'],
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }]],
  markdown: {
    lineNumbers: true,
  },
  themeConfig: {
    variant: 'voidzero',
    siteTitle: 'Tempo',
    logo: { light: '/logo.svg', dark: '/logoFFF.svg', width: 24, height: 24 },
    outline: {
      level: [2, 3],
    },
    socialLinks: [{ icon: 'github', link: `https://github.com/${AUTHOR_NAME}/tempo` }],
    editLink: {
      pattern: 'https://github.com/zeMinng/tempo/tree/main/docs/:path',
      text: '在 github 上编辑此页面',
    },
    search: {
      provider: 'local',
    },
    nav,
    sidebar,
    footer: {
      message: 'MIT 协议',
      copyright: `版权所有 © 2026 ${AUTHOR_NAME} | 保留所有权利`,
      social: [{ icon: 'github', link: `https://github.com/${AUTHOR_NAME}/tempo` }],
    },
  },
  vite: {
    server: {
      host: true,
      open: '/',
    },
  },
})

export default extendConfig(config)