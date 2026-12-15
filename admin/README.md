# Tempo · 时序 运营后台

Tempo（时序）运营管理后台，基于 Vue 3 + TypeScript + Element Plus + Vite 6 + Pinia 构建，配套 `service/`（Spring Boot）后端服务。

## 常用命令

```bash
pnpm install
pnpm run dev          # 本地开发（默认端口 80，/dev-api 代理至 localhost:8080）
pnpm run build:stage  # 预发布环境构建
pnpm run build:prod   # 生产环境构建
```

## 目录说明

- `src/views/index.vue`：Tempo 运营工作台首页
- `src/views/app/`：C 端业务管理页面（C 端用户管理等）
- `src/views/system/`：系统管理与字典配置（普通字典、树形字典、用户/角色/菜单等）
- `src/views/monitor/`：系统与任务监控
- `src/assets/styles/`：全局主题令牌与 Element Plus 极简黑白灰样式覆写
