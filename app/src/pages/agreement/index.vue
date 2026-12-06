<template>
  <view class="page">
    <view class="doc-card">
      <view v-for="section in doc.sections" :key="section.heading" class="section">
        <text class="section-heading">{{ section.heading }}</text>
        <text v-for="(paragraph, index) in section.paragraphs" :key="index" class="paragraph">
          {{ paragraph }}
        </text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

interface DocSection {
  heading: string
  paragraphs: string[]
}

interface Doc {
  title: string
  sections: DocSection[]
}

const DOCS: Record<'user' | 'privacy', Doc> = {
  user: {
    title: '用户协议',
    sections: [
      {
        heading: '一、账号与使用',
        paragraphs: [
          '注册并登录 Tempo 账号后，你应妥善保管账号与登录凭证，因主动泄露或保管不当造成的损失由本人承担。',
          '你承诺不利用本应用从事违法违规活动，不录入侵犯他人权益或违反法律法规的内容。',
        ],
      },
      {
        heading: '二、内容与数据',
        paragraphs: [
          '你录入的事项、到期提醒等数据由本人负责，应用仅按你的设置进行记录、提醒与同步。',
          '你可随时在账号安全页管理绑定的登录方式，或申请删除账号及相关数据。',
        ],
      },
      {
        heading: '三、服务变更',
        paragraphs: [
          '应用功能可能随版本迭代进行调整、新增或下线，具体以当前实际版本为准。',
          '本协议如有更新，将在本页面公示，继续使用即视为接受更新后的条款。',
        ],
      },
    ],
  },
  privacy: {
    title: '隐私政策',
    sections: [
      {
        heading: '一、我们收集的信息',
        paragraphs: [
          '登录与绑定时收集手机号、邮箱或微信标识，用于创建和识别账号、完成身份验证。',
          '你录入的事项与到期数据用于提供提醒、云端同步与备份服务。',
        ],
      },
      {
        heading: '二、信息的使用',
        paragraphs: [
          '收集的信息仅用于提供账号服务、事项提醒与数据同步，不会用于与上述无关的用途。',
          '我们不会向第三方出售你的个人信息，法律法规另有规定的除外。',
        ],
      },
      {
        heading: '三、数据存储与保护',
        paragraphs: [
          '账号与事项数据存储于服务端数据库，传输与存储过程中采取必要的安全措施。',
          '你可以通过仓库 Issues 反馈隐私相关问题，或申请注销账号、删除个人数据。',
        ],
      },
    ],
  },
}

const type = ref<'user' | 'privacy'>('user')

const doc = computed(() => DOCS[type.value])

onLoad((query) => {
  type.value = query?.type === 'privacy' ? 'privacy' : 'user'
  uni.setNavigationBarTitle({ title: doc.value.title })
})
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  max-width: 900rpx;
  min-height: 100vh;
  margin: 0 auto;
  padding: 24rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  background: $tempo-bg;

  .doc-card {
    padding: 32rpx;
    border-radius: 8px;
    background: $tempo-panel;
  }

  .section {
    & + .section {
      margin-top: 32rpx;
    }

    .section-heading {
      display: block;
      margin-bottom: 16rpx;
      color: $tempo-ink;
      font-size: 28rpx;
      font-weight: 600;
      line-height: 1.5;
    }

    .paragraph {
      display: block;
      margin-bottom: 12rpx;
      color: $tempo-ink2;
      font-size: 26rpx;
      line-height: 1.8;
      text-align: justify;
    }
  }
}
</style>
