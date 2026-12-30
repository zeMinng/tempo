import type { Theme } from 'vitepress'
import BaseTheme, { themeContextKey } from '@voidzero-dev/vitepress-theme'

import ApiEndpoint from './components/ApiEndpoint.vue'
import ApiMethod from './components/ApiMethod.vue'

import logoDark from '/logo.svg'
import logoLight from '/logoFFF.svg'
import footerBg from '/footer-bg.jpg'
import monoIcon from '@assets/icons/viteplus-mono.svg'
import './styles.css'

export default {
  extends: BaseTheme,
  enhanceApp({ app }) {
    app.component('ApiEndpoint', ApiEndpoint)
    app.component('ApiMethod', ApiMethod)

    app.provide(themeContextKey, {
      logoDark,
      logoLight,
      logoAlt: 'Tempo',
      footerBg,
      monoIcon,
    })
  },
} satisfies Theme