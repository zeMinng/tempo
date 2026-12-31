# 小程序接口文档

## 概要

小程序（C 端）全部接口索引。范围是 `service/ruoyi-app` 下 `/auth/**` 与 `/app/**` 两个命名空间，共 **40** 个；后台管理端（`/system/**`、`/monitor/**`）不在本文范围。字段口径以服务端实现为准，前端封装见 `app/src/api/*.ts`；路径与方法按标准 REST 组织，规则与例外见「二、REST 写法」。

::: tip 怎么读
先看「通用约定」拿请求根、鉴权与错误码，再看「REST 写法」确认路径命名；最后从「接口总览」按模块进详情页。每个接口页都是同一套结构：鉴权与限流 → 请求参数 → 响应 → 报错。
:::

## 一、通用约定

### 1. 请求与鉴权

| 项                | 约定                                                                      |
| ----------------- | ------------------------------------------------------------------------- |
| 请求根            | `VITE_API_BASE_URL`，默认 `http://127.0.0.1:8080/api`；下文路径均相对该根 |
| 方法              | `GET` / `POST` / `PUT` / `DELETE`，无 `PATCH`                             |
| 请求体            | `application/json`；上传走 `multipart/form-data`                          |
| 令牌              | 登录返回 `accessToken`，请求头 `Authorization: Bearer <token>`            |
| 令牌有效期        | 30 分钟；剩余不足 20 分钟时访问自动续期 30 分钟                           |
| 令牌隔离          | C 端令牌只能访问 `/auth/**`、`/app/**`，越界返回 `403`                    |
| 未登录 / 令牌失效 | 返回 `401`，前端清登录态并提示去登录                                      |

除下列 5 个匿名接口，其余全部需要令牌：

- `POST /auth/wechat-login`
- `POST /auth/code/send`
- `POST /auth/password-login`
- `POST /auth/register`
- `POST /auth/password/reset`

### 2. 统一响应

```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {}
}
```

| 字段   | 类型   | 说明                                                                   |
| ------ | ------ | ---------------------------------------------------------------------- |
| `code` | number | `200` 成功；`401` 未登录；`403` 越权；`500` 业务错误；`40901` 身份冲突 |
| `msg`  | string | 成功为「操作成功」，失败为可直接展示的中文原因                         |
| `data` | any    | 业务数据；接口无返回值时该字段缺省                                     |

### 3. 错误码

| code  | 含义         | 出现场景                                                 |
| ----- | ------------ | -------------------------------------------------------- |
| 200   | 成功         | —                                                        |
| 401   | 未认证       | 未带令牌、令牌过期或被吊销                               |
| 403   | 越权         | 用 C 端令牌访问后台接口，或反向                          |
| 500   | 业务校验失败 | 参数不合法、记录不存在、状态不允许等，`msg` 给出具体原因 |
| 40901 | 身份冲突     | 邮箱 / 手机号 / 微信已绑定到其他账号                     |

### 4. 数据格式

| 项         | 约定                                                                                 |
| ---------- | ------------------------------------------------------------------------------------ |
| 日期       | `YYYY-MM-DD`，如 `2026-12-30`                                                        |
| 时间       | `HH:mm`，如 `09:00`                                                                  |
| 时间戳     | `createTime` / `updateTime` 为 `yyyy-MM-dd HH:mm:ss` 字符串                          |
| 数量       | 天数、库存为整数；金额、身材数据为小数                                               |
| `id`       | 事项、物件、档案的 `id` 出参统一为字符串                                             |
| 自定义字段 | `{ "label": "尺寸", "value": "L", "unit": "cm" }`，`unit` 可缺省                     |
| 分页       | 入参 `pageNum`（从 1 起）、`pageSize`；出参含 `rows`、`total`、`pageNum`、`pageSize` |

## 二、REST 写法

路径只放资源，动词交给 HTTP 方法；状态与动作作为子资源挂在单条资源下。新增接口照这套写法起名，已存在的偏差见本节末尾。

### 1. 资源 × 方法

- **列表** `GET /资源复数` — 如 `GET /app/tasks`、`GET /app/supplies`
- **详情** `GET /资源复数/{id}` — 如 `GET /app/tasks/{id}`、`GET /app/profile/archives/{id}`
- **新增** `POST /资源复数` — 如 `POST /app/tasks`、`POST /app/supplies`
- **整体修改** `PUT /资源复数/{id}` — 如 `PUT /app/tasks/{id}`
- **删除** `DELETE /资源复数/{id}` — 如 `DELETE /app/tasks/{id}`
- **动作 / 流水** `POST /资源复数/{id}/动作` — 如 `POST /app/tasks/{id}/logs`、`/pause`、`/resume`
- **跨资源流水** `GET /资源-logs` — 如 `GET /app/task-logs`、`GET /app/supply-logs`

起名规则：

- 资源名用英文小写复数：`tasks`、`supplies`、`archives`、`identities`、`categories`；不用单数，不用拼音。
- 路径段用连字符分词：`task-logs`、`supply-logs`；不用下划线，不用驼峰。
- 路径里不写动词后缀（`/add`、`/update`、`/delete`、`/getById`）。动词只出现在 `{id}` 之后作为动作子资源，且必须是 `POST`。
- 标识靠路径，筛选与分页靠 query：`GET /app/profile/archives?scope=closet&keyword=外套&pageNum=1&pageSize=20`、`GET /app/task-logs?start=2026-12-01&end=2026-12-31`。
- `PUT` 是整体覆盖（请求体给全可编辑字段），不是局部更新；本项目不用 `PATCH`。
- 有副作用的一律 `POST`，并在响应里回填服务端算好的结果（倒计时、额度、进度、新 `id`），前端不再自己算状态。
- 写操作默认非幂等，网络重试可能落下两条流水；目前只有 `POST /app/tasks/{id}/logs` 用 `requestId` 做了幂等（重复提交直接返回当前详情），新增动作接口照这个来。
- 动作接口在写流水的同时改父资源状态（完成、跳过、换新），不再额外调一次 `PUT` 改状态：两步之间失败会留下半成品，一次事务更稳。

### 2. 状态码口径

HTTP 传输层一律 `200`，业务结果看响应体 `code`：认证失败 `401`、越权 `403`、参数或状态校验失败 `500`（见「一、通用约定」）。新增返回新记录 `id`；删除与动作类接口可以只回 `code` 与 `msg`。

### 3. 还没统一成 REST 的几处

| 现状                                       | 标准写法                            |
| ------------------------------------------ | ----------------------------------- |
| `POST /app/profile/archives/add`           | `POST /app/profile/archives`        |
| `PUT /app/profile/archives/update/{id}`    | `PUT /app/profile/archives/{id}`    |
| `DELETE /app/profile/archives/delete/{id}` | `DELETE /app/profile/archives/{id}` |
| `PUT /app/profile/measures/update`         | `PUT /app/profile/measures`         |

这四条都在用若依脚手架的 `add/update/delete` 后缀写法：档案是普通资源，去掉动词、`id` 回到资源后面即可；身材是单例资源（一个人只有一份），直接 `PUT /app/profile/measures`。前端 `app/src/api/profile.ts` 与后端 Controller 已按现状对齐，改名要两端同时动，暂时保持不动。

## 三、接口总览

### 认证与会话（13）

登录、身份绑定、资料与会话三段，逐个接口见 [认证与会话](/api/auth)。

| 方法                     | 路径                                                   | 说明                    | 鉴权   |
| ------------------------ | ------------------------------------------------------ | ----------------------- | ------ |
| <ApiMethod m="POST" />   | [`/auth/wechat-login`](/api/auth#_1-微信一键登录)      | 微信一键登录            | 匿名   |
| <ApiMethod m="POST" />   | [`/auth/code/send`](/api/auth#_2-发送验证码)           | 发送邮箱 / 手机号验证码 | 匿名   |
| <ApiMethod m="POST" />   | [`/auth/password-login`](/api/auth#_3-密码登录)        | 账号密码登录            | 匿名   |
| <ApiMethod m="POST" />   | [`/auth/register`](/api/auth#_4-注册账号)              | 验证码注册并设密码      | 匿名   |
| <ApiMethod m="POST" />   | [`/auth/password/reset`](/api/auth#_1-重置密码)        | 忘记密码重置            | 匿名   |
| <ApiMethod m="POST" />   | [`/auth/password/set`](/api/auth#_2-设置密码)          | 登录态设置 / 修改密码   | 需登录 |
| <ApiMethod m="POST" />   | [`/auth/identity/bind`](/api/auth#_3-绑定邮箱或手机号) | 绑定邮箱 / 手机号       | 需登录 |
| <ApiMethod m="POST" />   | [`/auth/identity/wechat-bind`](/api/auth#_4-绑定微信)  | 绑定微信                | 需登录 |
| <ApiMethod m="POST" />   | [`/auth/identity/unbind`](/api/auth#_5-解绑身份)       | 解绑身份                | 需登录 |
| <ApiMethod m="GET" />    | [`/auth/identities`](/api/auth#_1-身份列表)            | 已绑定身份列表          | 需登录 |
| <ApiMethod m="GET" />    | [`/auth/profile`](/api/auth#_2-读取资料)               | 当前用户资料            | 需登录 |
| <ApiMethod m="PUT" />    | [`/auth/profile`](/api/auth#_3-更新资料)               | 改昵称 / 头像           | 需登录 |
| <ApiMethod m="DELETE" /> | [`/auth/logout`](/api/auth#_4-退出登录)                | 退出登录                | 需登录 |

### 字典（3）

档案与事项表单依赖的三份字典，字段含义见 [字典](/api/dict)。

| 方法                  | 路径                                                       | 说明               | 鉴权   |
| --------------------- | ---------------------------------------------------------- | ------------------ | ------ |
| <ApiMethod m="GET" /> | [`/app/dict/profile/categories`](/api/dict#_1-类别字典)    | 类别字典（两级树） | 需登录 |
| <ApiMethod m="GET" /> | [`/app/dict/profile/places`](/api/dict#_2-位置字典)        | 位置字典           | 需登录 |
| <ApiMethod m="GET" /> | [`/app/dict/profile/templates`](/api/dict#_3-参数模板字典) | 参数模板字典       | 需登录 |

### 档案与身材（7）

身材数据与档案的读写，详见 [档案与身材](/api/profile)。

| 方法                     | 路径                                                            | 说明         | 鉴权   |
| ------------------------ | --------------------------------------------------------------- | ------------ | ------ |
| <ApiMethod m="GET" />    | [`/app/profile/measures`](/api/profile#_1-身材数据)             | 身材数据     | 需登录 |
| <ApiMethod m="PUT" />    | [`/app/profile/measures/update`](/api/profile#_2-保存身材数据)  | 保存身材数据 | 需登录 |
| <ApiMethod m="GET" />    | [`/app/profile/archives`](/api/profile#_1-档案列表)             | 档案分页列表 | 需登录 |
| <ApiMethod m="GET" />    | [`/app/profile/archives/{id}`](/api/profile#_2-档案详情)        | 档案详情     | 需登录 |
| <ApiMethod m="POST" />   | [`/app/profile/archives/add`](/api/profile#_3-新增档案)         | 新增档案     | 需登录 |
| <ApiMethod m="PUT" />    | [`/app/profile/archives/update/{id}`](/api/profile#_4-修改档案) | 修改档案     | 需登录 |
| <ApiMethod m="DELETE" /> | [`/app/profile/archives/delete/{id}`](/api/profile#_5-删除档案) | 删除档案     | 需登录 |

### 事项（9）

类型结构、增删改查与动作，详见 [事项](/api/task)。

| 方法                     | 路径                                              | 说明               | 鉴权   |
| ------------------------ | ------------------------------------------------- | ------------------ | ------ |
| <ApiMethod m="GET" />    | [`/app/tasks`](/api/task#_1-事项列表)             | 事项列表           | 需登录 |
| <ApiMethod m="GET" />    | [`/app/tasks/{id}`](/api/task#_2-事项详情)        | 事项详情           | 需登录 |
| <ApiMethod m="POST" />   | [`/app/tasks`](/api/task#_3-新增事项)             | 新增事项           | 需登录 |
| <ApiMethod m="PUT" />    | [`/app/tasks/{id}`](/api/task#_4-修改事项)        | 修改事项           | 需登录 |
| <ApiMethod m="DELETE" /> | [`/app/tasks/{id}`](/api/task#_5-删除事项)        | 删除事项           | 需登录 |
| <ApiMethod m="POST" />   | [`/app/tasks/{id}/logs`](/api/task#_1-完成或跳过) | 完成 / 跳过        | 需登录 |
| <ApiMethod m="POST" />   | [`/app/tasks/{id}/pause`](/api/task#_2-暂停事项)  | 暂停事项           | 需登录 |
| <ApiMethod m="POST" />   | [`/app/tasks/{id}/resume`](/api/task#_3-恢复事项) | 恢复事项           | 需登录 |
| <ApiMethod m="GET" />    | [`/app/task-logs`](/api/task#_1-事项记录)         | 事项记录（按日期） | 需登录 |

### 物件（7）

物件状态切换与使用流水，详见 [物件](/api/supply)。

| 方法                   | 路径                                                     | 说明                            | 鉴权   |
| ---------------------- | -------------------------------------------------------- | ------------------------------- | ------ |
| <ApiMethod m="GET" />  | [`/app/supplies`](/api/supply#_1-物件列表)               | 物件列表                        | 需登录 |
| <ApiMethod m="GET" />  | [`/app/supplies/{id}`](/api/supply#_2-物件详情)          | 物件详情                        | 需登录 |
| <ApiMethod m="POST" /> | [`/app/supplies`](/api/supply#_3-新增物件)               | 新增物件                        | 需登录 |
| <ApiMethod m="POST" /> | [`/app/supplies/{id}/logs`](/api/supply#_1-记录物件动作) | 物件动作（换新 / 购买 / 开封…） | 需登录 |
| <ApiMethod m="POST" /> | [`/app/supplies/{id}/pause`](/api/supply#_2-暂停物件)    | 暂停物件                        | 需登录 |
| <ApiMethod m="POST" /> | [`/app/supplies/{id}/resume`](/api/supply#_3-恢复物件)   | 恢复物件                        | 需登录 |
| <ApiMethod m="GET" />  | [`/app/supply-logs`](/api/supply#_1-物件流水)            | 物件流水（按日期）              | 需登录 |

### 上传（1）

单张图片上传，详见 [上传](/api/upload)。

| 方法                   | 路径                                     | 说明     | 鉴权   |
| ---------------------- | ---------------------------------------- | -------- | ------ |
| <ApiMethod m="POST" /> | [`/app/upload`](/api/upload#_1-图片上传) | 图片上传 | 需登录 |

## 四、前端调用对照

| 文件                     | 覆盖接口                                    |
| ------------------------ | ------------------------------------------- |
| `app/src/api/auth.ts`    | `/auth/**` 全部 13 个                       |
| `app/src/api/dict.ts`    | `/app/dict/profile/**` 3 个                 |
| `app/src/api/profile.ts` | `/app/profile/**` 7 个                      |
| `app/src/api/task.ts`    | `/app/tasks/**`、`/app/task-logs` 9 个      |
| `app/src/api/supply.ts`  | `/app/supplies/**`、`/app/supply-logs` 7 个 |
| `app/src/api/upload.ts`  | `/app/upload` 1 个                          |

## 五、文档组件

接口头与总览表格的标签由两个全局组件渲染，md 里直接写标签，不用手写「鉴权 · 限流」那行：

| 组件          | 写法                                             | 呈现                                                                         |
| ------------- | ------------------------------------------------ | ---------------------------------------------------------------------------- |
| `ApiEndpoint` | `<ApiEndpoint method="GET" path="/app/tasks" />` | 细描边一行：方法固定列 + 路径（悬停可复制）+ 右侧鉴权 · 限流，多接口上下对齐 |
| `ApiMethod`   | `<ApiMethod m="POST" />`                         | 总览表格里的彩色方法字，无底色                                               |

可选属性：`auth="anon"` 标为匿名（不写即需登录）、`rate="10 次 / 小时"`（不写即无限流）、`note="……"` 在卡片补一句副作用或坑。

标题只写中文接口名，方法和路径交给组件，右侧目录才不会一串英文路径。
