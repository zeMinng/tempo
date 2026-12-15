<template>
  <div class="sidebar-logo-container" :class="{ collapse, 'is-dark-sidebar': isDarkSidebar }">
    <transition name="sidebarLogoFade" mode="out-in">
      <router-link :key="collapse ? 'collapse' : 'expand'" class="sidebar-logo-link" to="/">
        <span class="sidebar-brand-mark" aria-hidden="true">时</span>
        <span v-if="!collapse" class="sidebar-brand-text">
          <strong class="sidebar-title">{{ title }}</strong>
          <span v-if="appName" class="sidebar-subtitle">{{ appName }}</span>
        </span>
      </router-link>
    </transition>
  </div>
</template>

<script setup lang="ts">
import useSettingsStore from '@/store/modules/settings'
import variables from '@/assets/styles/variables.module.scss'

defineProps({
  collapse: {
    type: Boolean,
    required: true
  }
})

const title = import.meta.env.VITE_APP_TITLE || 'Tempo'
const appName = import.meta.env.VITE_APP_NAME || '时序'
const settingsStore = useSettingsStore()
const sideTheme = computed(() => settingsStore.sideTheme)
const isDarkSidebar = computed(() => !settingsStore.isDark && settingsStore.navType != 3 && sideTheme.value === 'theme-dark')

const getLogoBackground = computed(() => {
  if (settingsStore.isDark) {
    return 'var(--sidebar-bg)'
  }
  if (settingsStore.navType == 3) {
    return variables.menuLightBg
  }
  return sideTheme.value === 'theme-dark' ? variables.menuBg : variables.menuLightBg
})

const getLogoTextColor = computed(() => {
  if (settingsStore.isDark) {
    return 'var(--sidebar-logo-text)'
  }
  if (settingsStore.navType == 3) {
    return variables.menuLightText
  }
  return sideTheme.value === 'theme-dark' ? '#ffffff' : variables.menuLightText
})
</script>

<style lang="scss" scoped>
.sidebarLogoFade-enter-active {
  transition: opacity 0.2s ease;
}

.sidebarLogoFade-leave-active {
  transition: opacity 0.12s ease;
}

.sidebarLogoFade-enter-from,
.sidebarLogoFade-leave-to {
  opacity: 0;
}

.sidebar-logo-container {
  position: relative;
  display: flex;
  align-items: center;
  height: 50px;
  background: v-bind(getLogoBackground);
  border-bottom: 1px solid var(--tempo-line, #ececea);
  overflow: hidden;

  .sidebar-logo-link {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    height: 100%;
    width: 100%;
    padding: 0 14px;
    text-decoration: none;
  }

  .sidebar-brand-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: #171717;
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;
    line-height: 1;
  }

  .sidebar-brand-text {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    min-width: 0;
    white-space: nowrap;
  }

  .sidebar-title {
    margin: 0;
    color: v-bind(getLogoTextColor);
    font-weight: 600;
    font-size: 15px;
    letter-spacing: 0.3px;
    line-height: 1;
  }

  .sidebar-subtitle {
    color: var(--tempo-ink3, #9a9a97);
    font-size: 12px;
    font-weight: 400;
    line-height: 1;
  }

  &.is-dark-sidebar {
    border-bottom-color: rgba(255, 255, 255, 0.08);

    .sidebar-brand-mark {
      background: var(--el-color-primary, #409eff);
      color: #ffffff;
    }

    .sidebar-subtitle {
      color: rgba(255, 255, 255, 0.55);
    }
  }

  &.collapse {
    .sidebar-logo-link {
      padding: 0;
    }
  }
}

html.dark .sidebar-logo-container {
  border-bottom-color: var(--el-border-color);

  .sidebar-brand-mark {
    background: #f5f5f4;
    color: #171717;
  }
}
</style>
