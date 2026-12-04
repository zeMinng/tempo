# CLAUDE.md

本文件为 Claude Code / 编码 Agent 提供项目上下文，帮助快速理解架构、约定与当前状态。

## 项目概述

**Tempo · 时序** — 轻量生活周期管理与到期提醒工具。把「会重复发生的小事」（植物浇水、滤芯更换、车辆保养）和「固定期限事项」（证件、保单、订阅到期）统一管理，到期前提醒。

仓库为三端一体的 monorepo：

| 目录 | 端 | 技术栈 | 端口 / 入口 |
| --- | --- | --- | --- |
| `app/` | 小程序 / H5（C 端） | uni-app 3 + Vue 3 + TypeScript + Vite 5 + Pinia + `@wot-ui/ui` | 微信小程序 + H5 |
| `admin/` | 运营后台 | 若依 Vue3 TS（Vue 3 + Element Plus + Vite 6 + Pinia） | 开发端口 `80` |
| `service/` | 后端 | 若依 3.9.2（Spring Boot 4.1.2 + Java 17） | 端口 `8080`，`context-path: /` |

> 需求与排期文档：[`时序需求文档.md`](时序需求文档.md)（PRD，产品全量规格）、[`功能清单.md`](功能清单.md)（功能拆分、阶段划分与进度跟踪）。开发前先查这两个文档。

## 仓库结构

```
tempo/
├── app/                  # C 端小程序/H5（uni-app）
│   ├── src/
│   │   ├── api/          # 接口封装（auth.ts）
│   │   ├── composables/  # use-auth-guard.ts（页面登录态守卫）
│   │   ├── config/       # index.ts：从环境变量读配置
│   │   ├── pages/        # index 首页看板 / items 事项 / mine 我的 / login 登录
│   │   ├── stores/       # pinia（user.ts）
│   │   ├── types/        # api.ts（CommonResult 等）
│   │   ├── utils/        # request.ts（统一请求封装）
│   │   ├── pages.json    # 路由 + tabBar + easycom（wd-* 组件）
│   │   └── uni.scss      # $tempo-* 设计令牌
│   ├── .env              # 开发环境变量（API 地址、功能开关）
│   └── .env.production   # 生产覆盖
├── admin/                # 运营后台（若依 Vue3 TS，标准骨架）
│   └── src/{api,views,router,store,layout,components,plugins,utils}
├── service/              # 后端（若依 3.9.2，Maven 多模块）
│   ├── ruoyi-admin/      # 启动入口、若依后台控制器、resources（application.yml / druid / mybatis / logback）
│   ├── ruoyi-framework/  # 安全/拦截器/切面/多数据源/全局异常等
│   ├── ruoyi-system/     # 系统管理业务（用户/角色/菜单/字典等）
│   ├── ruoyi-app/        # C 端业务与接口（账号、微信登录等）
│   ├── ruoyi-quartz/     # 定时任务
│   ├── ruoyi-generator/  # 代码生成
│   ├── ruoyi-common/     # 通用工具、注解、常量、异常
│   └── sql/              # ry_20261117.sql（若依 31 张表）、quartz.sql
├── 时序需求文档.md
└── 功能清单.md
```

## 领域模型（核心概念）

所有事项只分**两种类型**，分类不改变类型：

- **循环周期型（cycle）**：重复发生的事务。周期方式四种——间隔天数 / 每周某天 / 每月某日 / 每年某月某日；完成后按规则计算下次到期日。
- **固定到期型（deadline）**：单一截止日期事项（证件、保单、订阅、药品有效期等）；到期后保持逾期，直到完成/续期/归档/删除。

**空间（Space）** 是数据归属边界：

- 个人空间：注册后自动创建，仅本人可见。
- 共享空间：用户创建并邀请成员，成员共享同一份数据（非各自复制）。
- 事项/分类/标签/完成历史/统计全部按空间隔离；成员退出即失权，历史留痕。

**状态**：`正常` / `即将到期` / `已到期` / `待开始`（循环事项未设首次执行日期）/ `已暂停`。

其他关键概念：分类（含内置示例与自定义）、标签、完成历史、置顶/暂停/归档、车辆里程周期（时间与里程任一达标即预警）。

## 当前实现状态（重要）

**业务功能尚未开始**，当前是骨架阶段：

- **app/**：微信登录链路已接通（`uni.login` code → `POST /auth/wechat-login` 换 JWT；启动时 `refreshProfile` 恢复登录态；`useAuthGuard` 守卫 tab 页）。但首页/事项/我的三个页面是 UI 占位（点击提示「功能开发中」），事项数据接口**尚未定义**。
- **service/**：纯若依骨架。**`/auth/wechat-login`、`/auth/profile`、`/auth/logout` 后端尚未实现**；`sql/` 中只有若依标准表（`sys_*` + `QRTZ_*`，共 31 张），无 Tempo 业务表。
- **admin/**：标准若依后台，无 Tempo 业务模块。

`功能清单.md` 的「现状小结」记录：共 161 个功能项（含 6 项预留扩展）+ 11 项待确认，建议按 阶段1(G/M)→阶段2(C/F/H 数据模型)→阶段4(R/S/P)→阶段5-6(M/B)→阶段7(A 账号)→阶段8(N 提醒)→阶段9(K/L/E) 推进。

## 常用命令

### app（C 端）

```bash
cd app
npm install
npm run dev:h5             # H5 开发
npm run dev:mp-weixin      # 微信小程序开发，产物 dist/dev/mp-weixin
npm run build:h5           # 产物 dist/build/h5
npm run build:mp-weixin    # 产物 dist/build/mp-weixin，微信开发者工具打开
npm run lint / lint:fix    # oxlint
npm run format / format:check  # oxfmt
npm run type-check         # vue-tsc
```

### admin（运营后台）

```bash
cd admin
pnpm install               # 使用 pnpm（存在 pnpm-lock.yaml / pnpm-workspace.yaml）
pnpm run dev               # 开发端口 80，/dev-api 代理到 localhost:8080
pnpm run build:prod        # 生产构建
```

### service（后端）

项目**不含 Maven Wrapper**，需本机 Maven 3.9+ 与 JDK 17：

```bash
cd service
mvn clean package -DskipTests
java -jar ruoyi-admin/target/ruoyi-admin.jar   # 或在 IDE 运行 com.ruoyi.RuoYiApplication
```

首次启动需建库并导入脚本：

```sql
CREATE DATABASE ry DEFAULT CHARACTER SET utf8mb4;
```

依次执行 `service/sql/ry_20261117.sql`、`service/sql/quartz.sql`。

## 关键约定

### 接口响应结构

- 后端统一返回 **`AjaxResult`**（`com.ruoyi.common.core.domain.AjaxResult`），成功码为 **200**；分页用 `TableDataInfo`。
- app 端以 `CommonResult<T>`（`app/src/types/api.ts`）对齐，解包逻辑在 `app/src/utils/request.ts`。
- ⚠️ **不一致点**：`request.ts` 判定成功用的是 `body.code === 0`，而若依 `AjaxResult.SUCCESS` 是 `200`。后端实现 Tempo 接口时需与 app 端对齐（统一成功码），否则 C 端会误判为错误。

### 接口地址

- 后端 `context-path` 为 `/`，**接口路径不带 `/api` 前缀**。
- app 的 `VITE_API_BASE_URL` 在 `app/.env`，默认 `http://127.0.0.1:8080`；`config/index.ts` 的代码默认值含 `/api` 仅作兜底，实际以 `.env` 为准。
- admin 走 `/dev-api` 代理（`admin/vite.config.ts` 重写为无前缀）。

### 登录与鉴权

- 微信登录：`uni.login` 拿 code → `POST /auth/wechat-login`（自动注册新用户）→ 返回 JWT。
- 后续请求携带 `Authorization: Bearer <token>`；token 存 uni 本地缓存 key `tempo_token`，用户信息 key `tempo_user`。
- 401 时 app 统一清登录态并 `reLaunch` 到登录页（防抖 `isRedirectingToLogin`）。
- 微信 `appid/secret` 写在 `service/ruoyi-admin/src/main/resources/application-local.yml`（**不入库**），启动 profile 改为 `druid,local`；出口 IP 需加微信后台 IP 白名单（`errcode 40164` 即未加白）。

### 配置位置

| 配置项 | 文件 | 默认值 |
| --- | --- | --- |
| MySQL | `service/ruoyi-admin/src/main/resources/application-druid.yml` | `localhost:3306/ry`，`root/123456` |
| Redis | `application.yml` 的 `spring.data.redis` | `localhost:6379`，库 0 |
| 激活 profile | `application.yml` 的 `spring.profiles.active` | `druid` |
| Token 密钥/有效期 | `application.yml` 的 `token.*` | `expireTime: 30` 分钟 |

### 前端设计令牌（app）

`app/src/uni.scss` 定义 `$tempo-*` 变量（颜色、圆角、阴影），页面样式直接引用，不要硬编码色值。核心：`$tempo-bg`(页面暖灰 #f5f5f4)、`$tempo-panel`(卡片白)、`$tempo-ink/ink2/ink3`(文字三级)、`$tempo-blue/red/amber/green`(品牌/语义色)、`$tempo-radius-*`、`$tempo-shadow-card/pop`。

组件使用 `@wot-ui/ui`（`wd-*` 前缀，`pages.json` 的 easycom 自动扫描）。

### 路径别名

- app：`@` → `src`（`tsconfig.json` / vite 均支持）。
- admin：`@` → `src`，`~` → 项目根（`admin/vite.config.ts`）。

### 其他

- app 用 `oxlint` + `oxfmt` 做规范检查与格式化，提交前应跑 `lint` 与 `format`。
- app 的 `.agents/skills/` 与 `skills-lock.json` 是 `wot-ui/open-wot` 提供的开发工具技能（wot-ui 主题/迁移/openspec 等），与业务无关，改动业务时不要触碰。
