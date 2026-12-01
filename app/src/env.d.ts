/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/ban-types
  const component: DefineComponent<{}, {}, any>
  export default component
}

// Uni-app 各端构建注入 NODE_ENV，此处补齐类型声明
declare const process: {
  env: {
    NODE_ENV: 'development' | 'production' | 'test'
  }
}
