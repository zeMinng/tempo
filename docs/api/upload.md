# 上传

## 概要

1 个接口：图片上传后拿到地址，写进 `cover` 再随业务提交。

## 一、上传

`multipart/form-data` 单文件提交，落盘规则与后台 `/common/upload` 一致，只是走 `/app` 命名空间。

### 1. 图片上传

<ApiEndpoint method="POST" path="/app/upload" note="响应字段在 data 之外，与 code、msg 同级" />

上传一张图片，返回可直接访问的地址。落盘逻辑与后台 `/common/upload` 相同，但在 `/app` 命名空间下另开一条：令牌端隔离会拦掉直连后台接口的请求。

#### 请求

`multipart/form-data`，字段名固定 `file`。

| 字段   | 类型 | 必填 | 说明     |
| ------ | ---- | ---- | -------- |
| `file` | file | 是   | 图片文件 |

#### 响应

::: warning 不包在 data 里
`url`、`fileName`、`originalFilename` 与 `code`、`msg` 同级，是唯一不按统一结构返回数据的接口。
:::

| 字段               | 类型   | 说明                             |
| ------------------ | ------ | -------------------------------- |
| `url`              | string | 完整可访问地址，直接写进 `cover` |
| `fileName`         | string | 服务端相对路径                   |
| `originalFilename` | string | 上传时的原文件名                 |

```json
{
  "code": 200,
  "msg": "操作成功",
  "url": "https://.../profile/upload/2026/12/30/a.png",
  "fileName": "/profile/upload/2026/12/30/a.png",
  "originalFilename": "a.png"
}
```

#### 调用约定

前端 `uploadImage()` 取顶层 `url`，写进草稿的 `cover`，再随事项 / 物件 / 档案一起提交；失败时 `code` 非 200 或缺少 `url`，按 `msg` 提示。
