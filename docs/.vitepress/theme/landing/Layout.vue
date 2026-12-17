<script setup>
// 与 vite 官方 docs 同样的写法：骨架组件来自 @voidzero-dev/vitepress-theme，
// 内容型区块（Hero / FeatureGrid）放在本目录，index.md 只负责挂载。
import Footer from '@components/oss/Footer.vue'
import HeadingSection from '@components/oss/HeadingSection.vue'
import Spacer from '@components/shared/Spacer.vue'

import FeatureGrid from './FeatureGrid.vue'
import Hero from './Hero.vue'
</script>

<template>
  <Hero />
  <HeadingSection
    heading="会忘记的，都是小事"
    subheading="时序把这些小事收进一处，到点自己跳出来。"
  />
  <FeatureGrid />
  <Spacer />
  <Footer
    heading="Tempo"
    subheading="让生活有序，让提醒恰时。"
    button-text="查看简介"
    button-link="/start"
  />
</template>