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
│   │   ├── store/        # pinia：index.ts 创建实例 + 出口，modules/ 放各模块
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
│   ├── ruoyi-app/        # C 端账号与认证（登录/注册/密码/身份绑定/资料）
│   ├── ruoyi-quartz/     # 定时任务
│   ├── ruoyi-generator/  # 代码生成
│   ├── ruoyi-common/     # 通用工具、注解、常量、异常
│   └── sql/              # 初始化脚本，01~06 按文件名序号执行（若依/Quartz 基线、C 端账号、后台菜单、树形字典、档案字典）
├── deploy/               # 部署（与服务器 /opt/tempo 一一对应）
│   ├── docker-compose.yml
│   ├── .env / .env.example   # 部署变量，.env 含密码不进仓库
│   ├── up.sh             # 服务器侧一键发版（load → 改 IMAGE_TAG → 重启 → 健康检查）
│   ├── scripts/          # 本地出包：build.bat（Windows）/ build.sh（bash）
│   ├── nginx/conf.d/tempo.conf
│   └── dist/             # 本地产物 tempo-backend-<日期>.tar，不进仓库
├── docs/                 # VitePress 文档站（tech/ 放部署与数据库设计等专题）
├── 时序需求文档.md
└── 功能清单.md
```

## 领域模型（核心概念）

模型分两层：**物件**承载参数与历史，**事项**承载「什么时候要动」。

**物件（Thing）三形态**：

- **档案型（archive）**：只存参数，无时效，不产生事项、不进首页。衣服尺码归「我的 → 衣橱」。
- **更换型（replace）**：按 `replaceDays` 到期提醒更换（毛巾、牙刷、滤芯），与周期性事项一对一。
- **消耗型（consume）**：有库存与生命周期（洗面奶、牙膏），购买 / 开封 / 用完三个动作，派生剩余天数、日均成本、均价。

**事项（Item）五类**，按进度模型划分，不扩展第六类：

- 周期性（cycle）：每 N 天 / 每月某日 / 每年某月某日，完成后从完成日重算。
- 频次性（frequency）：本周期内需完成 N 次，达标后本轮重算。
- 累计型（total）：只有目标与进度，无逾期。
- 提醒（remind）：无周期可反复完成，做完当日离场。
- 一次性（once）：有截止日，完成即归档。

物件历史只存事件（`purchase` / `open` / `replace` / `finish` / `discard` / `note`），其余指标实时派生，不落冗余字段。状态一律派生。

**空间（Space）** 是数据归属边界：

- 个人空间：注册后自动创建，仅本人可见。
- 共享空间：用户创建并邀请成员，成员共享同一份数据（非各自复制）。
- 事项/分类/标签/完成历史/统计全部按空间隔离；成员退出即失权，历史留痕。

**状态**：`正常` / `即将到期` / `已到期` / `待开始`（循环事项未设首次执行日期）/ `已暂停`。

其他关键概念：分类（含内置示例与自定义）、标签、完成历史、置顶/暂停/归档、车辆里程周期（时间与里程任一达标即预警）。

## 当前实现状态（重要，2026-12-04）

**账号体系已落地，业务主体未开始**：

- **app/**：登录链路完整——微信 `uni.login` code 登录、邮箱/手机号密码登录、验证码注册、忘记密码重置、账号安全页（绑定邮箱/手机号、绑定微信、设置密码）、启动 `refreshProfile` 恢复登录态、`useAuthGuard` 守卫 tab 页、401 统一清登录态并 `reLaunch`。**首页「今天」已做成静态演示**——五类事项 + 四层面板（`components/today/*`），数据全在 `store/modules/today.ts`（假数据），日历回放与事项详情页可点；**事项 / 空间仍是静态壳**（空态文案 + 「即将开放」提示，`SpaceSwitcher` 写死个人空间），业务接口尚未定义。**物件 / 衣橱尚未开始**。
- **service/**：
  - `ruoyi-app` 已实现 `/auth/*` 全套：`wechat-login`（自动建号）、`code/send`、`password-login`、`register`、`password/reset`、`password/set`、`identity/bind`、`identity/wechat-bind`、`identities`、`profile`、`logout`。
  - C 端账号独立建表（`tempo_user` / `tempo_user_wechat` / `tempo_user_identity`），与 `sys_user` 完全隔离；C 端 token 写 Redis `app_tokens:` 前缀，`JwtAuthenticationTokenFilter` 按 `/auth/*`、`/app/*` 命名空间与 admin token 互斥，跨端访问返回 403。
  - 验证码：6 位 / 5 分钟 / 60 秒冷却 / 错 5 次作废 / 接口级 IP 限流，Redis 键为目标的 SHA-256 摘要；邮件走 Spring Mail，短信走通用 HTTP 网关（`tempo.auth.sms.*`），未配置时明确报「尚未配置」。
  - **事项、空间、分类、标签、完成历史、周期计算、状态、提醒、统计、导入导出全部未实现**，无对应表与接口。
- **admin/**：若依标准骨架，包含「App 管理 → C端用户」及「系统管理 → 树形字典」；普通字典沿用若依系统管理页面。

`功能清单.md` 的 A 组（账号 23 项）已按代码回写状态；剩余缺口集中在微信手机号一键授权、验证码登录、账号合并 / 换绑 / 解绑 / 注销、多端登出、密码错误锁定。全量 161 项 + 11 项待确认，建议按 阶段1(G/M)→阶段2(C/F/H 数据模型)→阶段4(R/S/P)→阶段5-6(M/B)→阶段8(N 提醒)→阶段9(K/L/E) 推进（阶段 7 账号已完成主体）。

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

依次执行 `service/sql/01_ry_20261117.sql`、`02_quartz.sql`、`03_tempo_app.sql`（C 端账号表）、`04_tempo_admin_menu.sql`（「App 管理」菜单）、`05_tempo_tree_dict.sql`（树形字典表、菜单和档案类别种子）、`06_tempo_profile.sql`（档案位置、参数模板与字段的若依普通字典种子）。

## 关键约定

### 接口响应结构

- 后端统一返回 **`AjaxResult`**（`com.ruoyi.common.core.domain.AjaxResult`），成功码为 **200**；分页用 `TableDataInfo`。
- app 端以 `CommonResult<T>`（`app/src/types/api.ts`）对齐，解包逻辑在 `app/src/utils/request.ts`。
- 成功码已统一为 **`200`**（`request.ts` 按 `body.code === 200` 解包），与 `AjaxResult.SUCCESS` 一致；新接口不要再引入 `0`。

### 接口地址

- 后端 `context-path` 为 `/`，**接口路径不带 `/api` 前缀**。
- app 的 `VITE_API_BASE_URL` 在 `app/.env`，当前生效值是局域网 IP（`192.168.1.3:8080`，真机联调用；仅模拟器/H5 可切 `127.0.0.1`）；`config/index.ts` 的代码默认值含 `/api` 仅作兜底，实际以 `.env` 为准。
- admin 走 `/dev-api` 代理（`admin/vite.config.ts` 重写为无前缀）。

### 登录与鉴权

- 微信登录：`uni.login` 拿 code → `POST /auth/wechat-login`（自动注册新用户）→ 返回 JWT。
- 其他入口：邮箱/手机号 + 密码（`/auth/password-login`）、验证码注册（`/auth/register`）、忘记密码（`/auth/password/reset`）；登录后在「账号安全」页绑定身份或设置密码。
- 后续请求携带 `Authorization: Bearer <token>`；token 存 uni 本地缓存 key `tempo_token`，用户信息 key `tempo_user`。
- C 端与后台 token 隔离：C 端 `LoginUser` 的 `loginType` 为 `app`，token 存 Redis `app_tokens:` 前缀；`JwtAuthenticationTokenFilter` 限制 app token 只能访问 `/auth/*`、`/app/*`，admin token 不能访问 C 端命名空间。
- 401 时 app 统一清登录态并 `reLaunch` 到登录页（防抖 `isRedirectingToLogin`）；403（跨端越权）按普通业务错误提示。
- 微信 `appid/secret` 写在 `service/ruoyi-admin/src/main/resources/application-local.yml`（已加入 `service/.gitignore`，**不入库**）；`application.yml` 默认激活 `druid,local`，缺该文件时启动会报错，需本地自建或临时改回 `druid`。出口 IP 需加微信后台 IP 白名单（`errcode 40164` 即未加白）。

### 配置位置

| 配置项 | 文件 | 默认值 |
| --- | --- | --- |
| MySQL | `service/ruoyi-admin/src/main/resources/application-druid.yml` | `localhost:3306/ry`，`root/123456` |
| Redis | `application.yml` 的 `spring.data.redis` | `localhost:6379`，库 0 |
| 激活 profile | `application.yml` 的 `spring.profiles.active` | `druid,local` |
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

## 待办（后端/后台开工后回填）

- 档案类别、位置和参数模板已由后端字典接口下发；类别使用树形字典，位置与模板使用若依普通字典。
- 新增只落本地缓存（`tempo:snapshot:v1`）；接口通了换成 `POST /app/items`、`POST /app/things`，并删掉 watch 里的落盘。
- 更换型物件暂不自动生成一对一周期事项，只由物件自身驱动首页分区；等提醒通道落地再决定是否补。
