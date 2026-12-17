import type { DefaultTheme } from 'vitepress'

declare global {
  type NavItem = DefaultTheme.NavItem
  type SidebarItem = DefaultTheme.SidebarItem
  type ThemeConfig = DefaultTheme.Config
}

export {}