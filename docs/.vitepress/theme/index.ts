import type { Theme } from 'vitepress'
import BaseTheme, { themeContextKey } from '@voidzero-dev/vitepress-theme'

import logoDark from '/logo.svg'
import logoLight from '/logoFFF.svg'
import footerBg from '/footer-bg.jpg'
import monoIcon from '@assets/icons/viteplus-mono.svg'
import './styles.css'

export default {
  extends: BaseTheme,
  enhanceApp({ app }) {
    app.provide(themeContextKey, {
      logoDark,
      logoLight,
      logoAlt: 'Tempo',
      footerBg,
      monoIcon,
    })
  },
} satisfies Theme