# 认证与会话

## 概要

13 个接口分三段：登录（微信、密码、验证码、注册）、密码与身份（改密码、绑定与解绑）、资料与会话（昵称头像、身份列表、退出）。除登录与验证码那 5 个匿名入口，其余都要带令牌。

## 一、登录

微信授权、密码、验证码三条路都换回同一个令牌结构，按端上已有条件选一条即可。

### 1. 微信一键登录

<ApiEndpoint method="POST" path="/auth/wechat-login" auth="anon" />

微信一键登录：`uni.login` 拿到 code 换 token。首次登录自动建账号，昵称「微信用户」。

#### 请求体

| 字段   | 类型   | 必填 | 说明                      |
| ------ | ------ | ---- | ------------------------- |
| `code` | string | 是   | `wx.login` 返回的临时凭证 |

#### 响应

| 字段          | 类型    | 说明                                                      |
| ------------- | ------- | --------------------------------------------------------- |
| `userId`      | number  | 用户 ID                                                   |
| `accessToken` | string  | JWT 令牌                                                  |
| `expiresTime` | string  | 过期时间，`yyyy-MM-dd HH:mm:ss`                           |
| `nickname`    | string  | 昵称                                                      |
| `avatar`      | string  | 头像地址，可为空                                          |
| `needProfile` | boolean | 昵称为空或仍是占位值时 `true`，前端据此决定是否弹完善资料 |

```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "userId": 10001,
    "accessToken": "eyJhbGciOi...",
    "expiresTime": "2026-12-30 20:15:00",
    "nickname": "微信用户",
    "avatar": "",
    "needProfile": true
  }
}
```

#### 报错

- `登录凭证 code 不能为空`
- `账号已被停用`
- `微信登录失败` —— 微信服务端校验不通过

### 2. 发送验证码

<ApiEndpoint method="POST" path="/auth/code/send" auth="anon" rate="同 IP + 账号 20 次 / 小时" />

发送 6 位验证码，用于注册、重置密码、绑定或解绑身份。同一账号 60 秒内只能发一次，验证码有效期 5 分钟，连续错 5 次作废。

#### 请求体

| 字段     | 类型   | 必填 | 说明                                               |
| -------- | ------ | ---- | -------------------------------------------------- |
| `type`   | string | 是   | `EMAIL` 或 `PHONE`，大小写不敏感                   |
| `target` | string | 是   | 邮箱（统一转小写）或手机号（去掉空格、括号、横线） |

#### 响应

无业务数据（`data` 缺省），只看 `code` / `msg`。

#### 报错

- `登录方式无效`
- `邮箱或手机号格式不正确`
- `验证码已发送，请稍后再试`
- `验证码功能暂未开放`

### 3. 密码登录

<ApiEndpoint method="POST" path="/auth/password-login" auth="anon" rate="同 IP + 账号 10 次 / 分钟" />

邮箱或手机号 + 密码登录。

#### 请求体

| 字段       | 类型   | 必填 | 说明                          |
| ---------- | ------ | ---- | ----------------------------- |
| `type`     | string | 是   | `EMAIL` 或 `PHONE`            |
| `target`   | string | 是   | 邮箱或手机号                  |
| `password` | string | 是   | 8–64 个字符，且不超过 72 字节 |

#### 响应

同微信登录，见上文响应字段表。

#### 报错

- `账号或密码错误`
- `账号已被停用`
- `密码需为 8–64 个字符，且不能超过 72 字节`

### 4. 注册账号

<ApiEndpoint method="POST" path="/auth/register" auth="anon" rate="同 IP + 账号 10 次 / 小时" />

验证码注册并设置密码，注册成功直接返回登录态（新用户昵称「Tempo用户」）。

#### 请求体

| 字段       | 类型   | 必填 | 说明               |
| ---------- | ------ | ---- | ------------------ |
| `type`     | string | 是   | `EMAIL` 或 `PHONE` |
| `target`   | string | 是   | 邮箱或手机号       |
| `code`     | string | 是   | 6 位数字验证码     |
| `password` | string | 是   | 8–64 个字符        |

#### 响应

同微信登录。

#### 报错

- `该账号已注册，请直接登录或重置密码`
- `验证码错误`
- `验证码已过期，请重新获取`
- `验证码错误次数过多，请重新获取`

## 二、密码与身份

登录后可以改密码，绑定或解绑邮箱、手机号、微信；身份相关操作成功都会吊销会话，重新登录即可。

### 1. 重置密码

<ApiEndpoint method="POST" path="/auth/password/reset" auth="anon" rate="同 IP + 账号 10 次 / 小时" />

忘记密码：用已注册邮箱或手机号的验证码重置密码，重置后该账号全部会话失效。

#### 请求体

| 字段       | 类型   | 必填 | 说明                 |
| ---------- | ------ | ---- | -------------------- |
| `type`     | string | 是   | `EMAIL` 或 `PHONE`   |
| `target`   | string | 是   | 已注册的邮箱或手机号 |
| `code`     | string | 是   | 6 位数字验证码       |
| `password` | string | 是   | 新密码，8–64 个字符  |

#### 响应

无业务数据。

#### 报错

- `账号尚未注册`
- `验证码错误` / `验证码已过期，请重新获取` / `验证码错误次数过多，请重新获取`

### 2. 设置密码

<ApiEndpoint method="POST" path="/auth/password/set" rate="同 IP + 账号 10 次 / 小时" />

登录态下二次验证后设置或修改密码，改完吊销全部会话。

#### 请求体

| 字段       | 类型   | 必填 | 说明                           |
| ---------- | ------ | ---- | ------------------------------ |
| `type`     | string | 是   | `EMAIL` 或 `PHONE`             |
| `target`   | string | 是   | 已绑定到当前账号的邮箱或手机号 |
| `code`     | string | 是   | 6 位数字验证码                 |
| `password` | string | 是   | 新密码，8–64 个字符            |

#### 响应

无业务数据。

#### 报错

- `验证码账号未绑定到当前 Tempo 账号`
- `密码需为 8–64 个字符，且不能超过 72 字节`

### 3. 绑定邮箱或手机号

<ApiEndpoint method="POST" path="/auth/identity/bind" rate="同 IP + 账号 10 次 / 小时" />

验证并绑定邮箱或手机号；同一类型已有绑定时为改绑。

#### 请求体

| 字段     | 类型   | 必填 | 说明                 |
| -------- | ------ | ---- | -------------------- |
| `type`   | string | 是   | `EMAIL` 或 `PHONE`   |
| `target` | string | 是   | 待绑定的邮箱或手机号 |
| `code`   | string | 是   | 6 位数字验证码       |

#### 响应

无业务数据。

#### 报错

- `该身份已绑定其他账号，请切换账号或完成二次验证后重试`（code `40901`）

### 4. 绑定微信

<ApiEndpoint method="POST" path="/auth/identity/wechat-bind" rate="同 IP + 账号 10 次 / 小时" />

把当前微信身份绑定到已登录账号。

#### 请求体

| 字段   | 类型   | 必填 | 说明                  |
| ------ | ------ | ---- | --------------------- |
| `code` | string | 是   | `wx.login` 的临时凭证 |

#### 响应

无业务数据。

#### 报错

- `登录凭证 code 不能为空`
- `该身份已绑定其他账号...`（code `40901`）

### 5. 解绑身份

<ApiEndpoint method="POST" path="/auth/identity/unbind" rate="同 IP + 账号 10 次 / 小时" />

解绑邮箱、手机号或微信。账号至少保留一种登录方式；解绑成功吊销该账号全部会话。

#### 请求体

| 字段     | 类型   | 必填     | 说明                                                    |
| -------- | ------ | -------- | ------------------------------------------------------- |
| `type`   | string | 是       | `EMAIL`、`PHONE` 或 `WECHAT`                            |
| `target` | string | 条件必填 | `type` 为 `EMAIL` / `PHONE` 时必填                      |
| `code`   | string | 是       | 邮箱 / 手机号为验证码；`WECHAT` 时为 `wx.login` 的 code |

#### 响应

无业务数据。

#### 报错

- `账号至少需要保留一种登录方式`
- `验证码身份未绑定到当前账号`
- `微信身份验证凭证不能为空`

## 三、资料与会话

读改昵称头像、列出已绑定身份，以及退出登录。

### 1. 身份列表

<ApiEndpoint method="GET" path="/auth/identities" />

当前账号已绑定的身份，固定返回三条（微信、手机号、邮箱）。

#### 请求参数

无。

#### 响应

| 字段          | 类型    | 说明                                               |
| ------------- | ------- | -------------------------------------------------- |
| `type`        | string  | `WECHAT` / `PHONE` / `EMAIL`                       |
| `maskedValue` | string  | 掩码后的账号；微信固定「微信已绑定」，未绑定为空串 |
| `bound`       | boolean | 是否已绑定                                         |

```json
[
  { "type": "WECHAT", "maskedValue": "微信已绑定", "bound": true },
  { "type": "PHONE", "maskedValue": "138****8888", "bound": true },
  { "type": "EMAIL", "maskedValue": "", "bound": false }
]
```

### 2. 读取资料

<ApiEndpoint method="GET" path="/auth/profile" />

当前登录用户资料，用于校验令牌、恢复登录态。

#### 请求参数

无。

#### 响应

| 字段       | 类型   | 说明             |
| ---------- | ------ | ---------------- |
| `id`       | number | 用户 ID          |
| `nickname` | string | 昵称             |
| `avatar`   | string | 头像地址，可为空 |

```json
{ "id": 10001, "nickname": "zeMinng", "avatar": "https://.../a.png" }
```

#### 报错

- `用户不存在`

### 3. 更新资料

<ApiEndpoint method="PUT" path="/auth/profile" />

只改传了的字段；昵称空串视为不改，头像空串表示清掉头像。

#### 请求体

| 字段       | 类型   | 必填 | 说明                 |
| ---------- | ------ | ---- | -------------------- |
| `nickname` | string | 否   | 1–20 个字            |
| `avatar`   | string | 否   | 图片地址，≤ 500 字符 |

#### 响应

同 `GET /auth/profile`，返回改完的最新资料。

#### 报错

- `昵称最多 20 个字`
- `头像地址过长`

### 4. 退出登录

<ApiEndpoint method="DELETE" path="/auth/logout" />

删除当前令牌对应的会话，前端同时清本地登录态。

#### 请求参数

无。

#### 响应

无业务数据。
