import type { LocaleConfig } from 'vitepress'

export const i18n: LocaleConfig = {
  root: {
    label: '简体中文',
    lang: 'zh-CN',
    themeConfig: {
      docFooter: { prev: '上一篇', next: '下一篇' },
      editLink: { text: '在 GitHub 编辑此页' },
      lastUpdated: {
        text: '最后更新',
        formatOptions: {
          dateStyle: 'short',
          timeStyle: 'medium',
        },
      },
      outline: { label: '本页目录' },
      langMenuLabel: '切换语言',
      returnToTopLabel: '返回顶部',
      outlineTitle: '本页目录',
      sidebarMenuLabel: '菜单',
      darkModeSwitchLabel: '切换外观',
      lightModeSwitchTitle: '切换到浅色模式',
      darkModeSwitchTitle: '切换到深色模式',
      notFound: {
        title: '抱歉，页面不见了',
        quote: '通往真理的道路总会有分叉口，显然你刚才选了一个不存在的方向。',
        linkLabel: 'Back to Home',
        linkText: '回到首页',
        code: '404',
      },
      search: {
        options: {
          translations: {
            button: {
              buttonText: '搜索',
              buttonAriaLabel: '搜索',
            },
            modal: {
              displayDetails: '显示详细列表',
              resetButtonTitle: '清除查询条件',
              backButtonTitle: '关闭搜索',
              noResultsText: '没有找到相关结果',
              footer: {
                selectText: '选择',
                selectKeyAriaLabel: '回车键',
                navigateText: '切换',
                navigateUpKeyAriaLabel: '向上箭头',
                navigateDownKeyAriaLabel: '向下箭头',
                closeText: '关闭',
                closeKeyAriaLabel: 'Esc 键',
              },
            },
          },
        },
      },
    },
  },
}