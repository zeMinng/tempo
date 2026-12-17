<script setup>
import CodeGroup from '@components/shared/CodeGroup.vue'

const installTabs = [
  { label: 'app', code: 'cd app && npm install && npm run dev:h5', prefix: '$ ' },
  { label: 'admin', code: 'cd admin && npm install && npm run dev', prefix: '$ ' },
  { label: 'service', code: 'cd service && mvn clean package -DskipTests', prefix: '$ ' },
]
</script>

<template>
  <div class="wrapper wrapper--ticks grid md:grid-cols-2 w-full border-nickel md:divide-x overflow-x-clip">
    <div class="flex flex-col p-6 sm:p-10 justify-between gap-12 sm:gap-20 items-center md:items-start min-w-0">
      <div class="flex flex-col gap-5 items-center md:items-start text-center md:text-left min-w-0">
        <a class="flex items-center gap-2" href="https://github.com/zeMinng/tempo" target="_blank">
          <span class="text-grey text-xs font-mono uppercase tracking-wide">By</span>
          <span class="text-white text-xs font-mono tracking-wide">zeMinng</span>
        </a>
        <h1 class="text-white text-balance w-full md:max-w-[25rem]">把小事交给时序</h1>
        <p class="text-white/70 md:text-lg w-full md:max-w-[27rem] text-pretty">
          轻量生活周期管理与到期提醒工具：会重复的小事按周期推算下一次，固定期限到期提醒，物件按形态分开管。
        </p>
        <div class="flex items-center gap-5 mt-8">
          <a href="/start" class="button button--primary inline-block w-fit">开始阅读</a>
          <a
            href="https://github.com/zeMinng/tempo"
            target="_blank"
            rel="noopener noreferrer"
            class="button inline-block w-fit"
          >
            View on GitHub
          </a>
        </div>
      </div>
      <CodeGroup
        :tabs="installTabs"
        class="hidden md:block w-full -mb-[16px]"
        style="
          --vp-code-tab-bg: var(--color-slate);
          --vp-code-block-bg: var(--color-slate);
          --vp-code-tab-divider: #000;
        "
      />
    </div>
    <div class="relative min-h-[22rem] sm:min-h-[30rem] overflow-hidden">
      <img
        src="/hero.jpg"
        alt="Tempo 时序"
        class="absolute inset-0 w-full h-full object-cover opacity-90"
        loading="lazy"
      />
    </div>
  </div>
</template>