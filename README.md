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

- **小程序 / H5**：uni-app 3（Vue 3 + TypeScript + Vite 5 + Pinia），一套代码双端运行；UI 组件 `@wot-ui/ui`；oxlint + oxfmt 负责规范检查与格式化
- **运营后台**：若依 Vue3 admin（Vue 3 + Element Plus + Vite），开发端口 80
- **后端**：若依 3.9.2（Spring Boot 4.1.2 + Java 17），MyBatis + Druid、Quartz、Spring Security + JWT、Redis、MySQL 8.0
- **错误处理**：统一返回结构 `AjaxResult`、错误码与全局异常处理器

## 📁 项目结构

```
tempo/
├── app/              # 小程序端（uni-app，微信小程序 + H5）
├── admin/            # 运营后台（若依 Vue3 + Element Plus）
├── service/          # 后端（若依 3.9.2，Spring Boot 4.1.2，端口 8080）
│   └── sql/          # 初始化脚本（01~06 按序号执行）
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

接口地址在 `app/.env` 的 `VITE_API_BASE_URL`，默认 `http://127.0.0.1:8080`。后端 `context-path` 为 `/`，接口路径不带 `/api` 前缀。

### 运营后台

```bash
cd admin
npm install
npm run dev             # 开发端口 80
npm run build:prod      # 生产构建
```

### 后端

项目未附带 Maven Wrapper，需本地安装 Maven 3.9+ 与 JDK 17。

```bash
cd service
mvn clean package -DskipTests
java -jar ruoyi-admin/target/ruoyi-admin.jar
```

也可以在 IDE 中直接运行 `com.ruoyi.RuoYiApplication`。

首次启动前需要建库并导入脚本：

```sql
CREATE DATABASE ry DEFAULT CHARACTER SET utf8mb4;
```

按文件名序号依次执行 `service/sql/` 下的脚本：`01_ry_20261117.sql` → `02_quartz.sql` → `03_tempo_app.sql` → `04_tempo_admin_menu.sql` → `05_tempo_tree_dict.sql` → `06_tempo_profile.sql` → `07_tempo_profile_data.sql`。

配置位置：

| 配置项 | 文件 | 默认值 |
| --- | --- | --- |
| MySQL | `service/ruoyi-admin/src/main/resources/application-druid.yml` | `localhost:3306/ry`，`root/123456` |
| Redis | `service/ruoyi-admin/src/main/resources/application.yml` 的 `spring.data.redis` | `localhost:6379`，库 0 |
| 激活 profile | `application.yml` 的 `spring.profiles.active` | `druid` |

### 微信登录联调

小程序端通过 `uni.login` 获取 code，调用 `POST /auth/wechat-login` 换取 JWT（自动注册新用户）；后续请求携带 `Authorization: Bearer <token>`。

| 场景 | 配置 |
| --- | --- |
| 本地小程序调试 | 在 `service/ruoyi-admin/src/main/resources/application-local.yml` 里写 `wechat.appid` / `wechat.secret`（该文件不入库），启动时把 profile 改为 `druid,local`；并把出口 IP 加入微信后台「开发设置 → IP 白名单」 |
| 生产环境 | 由部署环境的配置文件或环境变量承载 appid/secret，不要写进仓库 |

> 登录链路只走真实微信接口（`jscode2session`）。`errcode 40164` 表示出口 IP 不在白名单，网络切换后 IP 会变，需要重新加白。

具体命令以各目录下的 `package.json` / Maven 配置为准。

<div align="center">

*Stay in Rhythm.*

  <p>
    Tempo · Crafted with ❤️ by <a href="https://github.com/zeMinng">zeMinng</a><br />
    Released under the <a href="./LICENSE">MIT</a> License © 2026–present
  </p>
</div>
