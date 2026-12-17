<script setup>
const features = [
  {
    title: '五类事项',
    details: '周期性、频次性、累计型、提醒、一次性，按进度模型划分，规则定死，不留第六类。',
  },
  {
    title: '物件三形态',
    details: '档案型只记参数，更换型按天数到期，消耗型会用完并复购，一件物对应一个入口。',
  },
  {
    title: '四段今天页',
    details: '要处理、正在进行、即将到期、已完成，一次只看一段，段内完整展示，不折叠。',
  },
  {
    title: '周期自动推算',
    details: '间隔天数、每周某天、每月某日、每年某月某日，完成后直接给出下一次。',
  },
  {
    title: '三端同一份数据',
    details: 'uni-app、若依后台、Spring Boot 共用一套接口与模型，不做二次同步。',
  },
  {
    title: '账号与隔离',
    details: '微信一键授权登录，C 端 token 与后台权限完全分开，接口互不穿透。',
  },
]
</script>

<template>
  <section class="wrapper wrapper--ticks border-t grid md:grid-cols-2 divide-x divide-y divide-nickel">
    <div
      v-for="feature in features"
      :key="feature.title"
      class="p-5 sm:p-10 flex flex-col gap-3 justify-between"
    >
      <h5 class="text-balance sm:text-pretty text-white">{{ feature.title }}</h5>
      <p class="sm:max-w-[26rem] text-pretty">{{ feature.details }}</p>
    </div>
  </section>
</template>