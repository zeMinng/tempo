<div align="center">

# Tempo · 时序

**让生活有序，让提醒恰时。**

[![License](https://img.shields.io/badge/License-MIT-6366f1?style=flat-square)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/zeMinng/tempo?style=flat-square&color=6366f1)](https://github.com/zeMinng/tempo/stargazers)
[![UniApp](https://img.shields.io/badge/UniApp-2B9939?style=flat-square)](https://uniapp.dcloud.net.cn/)
[![Vue 3](https://img.shields.io/badge/Vue-3-42b883?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4-6DB33F?style=flat-square&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://www.mysql.com/)

</div>

## ✨ 为什么是 Tempo？

生活中有很多需要记住的小事：植物浇水、耗材消耗、家居清洁轮换、证件续期等等，它们总会在某个时间再次发生，却很容易被遗忘。

`Tempo` 是轻量周期管理与到期提醒工具，将周期事项与重要期限统一管理，让每件事都有迹可循，让每个提醒恰到好处。

## ✨ 功能特性

- **周期管理**：记录重复性事务，完成后自动计算下次执行时间。
- **到期追踪**：管理证件、保险、订阅等固定期限事项。
- **状态预警**：直观显示正常、即将到期和已到期状态。
- **分类管理**：支持事项分类、关键词搜索、编辑与归档。
- **多端运行**：基于 UniApp，一套代码支持微信小程序与 H5。

## 🎯 适用场景

居家维护、植物浇水、滤芯更换、车辆保养、证件续期、保险到期、会员续费、药品有效期、宠物疫苗及重要日程。

## 🛠️ 技术栈

- **前端**：UniApp（Vue 3 + TypeScript + Vite + Pinia），微信小程序与 H5 一套代码；oxlint + oxfmt 负责规范检查与格式化
- **后端**：Spring Boot 4 + Spring Data JPA + Spring Security（JWT）+ MySQL 8.0（Java 21）
- **错误处理**：统一返回结构 `CommonResult`、错误码枚举与全局异常处理器（参照芋道 ruoyi-vue-pro 风格）

## 📁 项目结构

```
tempo/
├── app/              # 前端（uni-app，微信小程序 + H5）
├── service/          # 后端（Spring Boot 4，默认端口 8080）
├── 时序需求文档.md    # 需求文档（全量功能清单）
└── 功能清单.md        # 功能拆分清单（开发排期 / 验收跟踪）
```

## 🚀 快速开始

### 前端

```bash
cd app
npm install
npm run dev:h5          # H5 开发
npm run dev:mp-weixin   # 微信小程序开发，产物在 dist/dev/mp-weixin
```

构建：

```bash
npm run build:h5         # 产物 dist/build/h5
npm run build:mp-weixin  # 产物 dist/build/mp-weixin，用微信开发者工具打开
```

代码规范（oxc 工具链）：

```bash
npm run lint          # oxlint 检查
npm run lint:fix      # 自动修复
npm run format        # oxfmt 格式化
npm run format:check  # 只检查不写入
```

### 后端

```bash
cd service
.\mvnw.cmd spring-boot:run    # Windows：启动后监听 8080
.\mvnw.cmd test               # 运行测试（H2 内存库，不依赖本地 MySQL）
```

数据库连接在 `service/src/main/resources/application.yaml` 的 `spring.datasource` 中配置，默认指向本地 MySQL 的 `tempo` 库；账号密码可通过 `MYSQL_USERNAME` / `MYSQL_PASSWORD` 环境变量覆盖。

### 微信登录联调

小程序端通过 `uni.login` 获取 code，调用 `POST /auth/wechat-login` 换取 JWT（自动注册新用户）；后续请求携带 `Authorization: Bearer <token>`。

| 场景 | 配置 |
| --- | --- |
| 本地小程序调试 | 把真实 appid/secret 写进 `application-local.yaml`（profile=local，已 gitignore），并把出口 IP 加入微信后台「开发设置 → IP 白名单」 |
| 生产环境 | `--spring.profiles.active=prod`，通过环境变量注入 `MYSQL_*`、`WECHAT_APPID`、`WECHAT_SECRET`、`TEMPO_TOKEN_SECRET` |

> 登录链路只走真实微信接口（`jscode2session`）。单元测试用 `@MockitoBean` 替换 `WechatClient`，生产代码不含任何模拟登录分支。

具体命令以各目录下的 `package.json` / Maven 配置为准。

<div align="center">

*Stay in Rhythm.*

  <p>
    Tempo · Crafted with ❤️ by <a href="https://github.com/zeMinng">zeMinng</a><br />
    Released under the <a href="./LICENSE">MIT</a> License © 2026–present
  </p>
</div>
