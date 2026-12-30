# 物件

## 概要

7 个接口分四段：物件与状态、增删查、动作（换新、购买、开封等）、流水。只有更换型会在新增时自动挂一条对应事项。

## 一、物件与状态

列表与详情返回同一结构，状态由服务端按动作流水算出。

### 1. 数据结构：物件对象

列表与详情返回同一结构，状态由服务端按动作流水算出。

| 字段                        | 类型    | 说明                                       |
| --------------------------- | ------- | ------------------------------------------ |
| `id`                        | string  | 物件 ID                                    |
| `title`                     | string  | 名称                                       |
| `form`                      | string  | `replace` / `consume`                      |
| `categoryCode` / `category` | string  | 类别编码与展示名                           |
| `placeCode` / `place`       | string  | 位置编码与展示名                           |
| `note` / `cover`            | string  | 备注、封面地址                             |
| `attrs`                     | array   | 自定义参数，元素为 `{ label, value }`      |
| `paused`                    | boolean | 是否暂停                                   |
| `spanDays`                  | number  | 一轮总天数：更换间隔，或消耗品单件可用天数 |
| `usedDays`                  | number  | 已用天数，更换型专用                       |
| `daysLeft`                  | number  | 剩余天数；消耗品没有在用件时为 0           |
| `stock`                     | number  | 消耗型当前库存                             |
| `active`                    | boolean | 消耗型是否有正在用的一件                   |
| `lastAt`                    | string  | 当前这一件的起算日                         |
| `spec`                      | string  | 消耗型规格，如 `120g`                      |
| `price`                     | number  | 最近一次购买金额                           |
| `channel`                   | string  | 最近一次购买渠道                           |
| `taskId`                    | string  | 更换型的对应事项 ID                        |

## 二、增删查

新增时只选更换型或消耗型，档案（只存参数）走档案接口。

### 1. 物件列表

<ApiEndpoint method="GET" path="/app/supplies" />

当前用户全部物件，每个物件带一份动作流水算出的最新状态。

#### 请求参数

无。

#### 响应

物件对象数组，结构见上方「数据结构」。

```json
[
  {
    "id": "7",
    "title": "电动牙刷头",
    "form": "replace",
    "categoryCode": "life_bath",
    "category": "生活 › 洗护",
    "placeCode": "bathroom",
    "place": "主卫",
    "note": "",
    "cover": "",
    "attrs": [],
    "paused": false,
    "spanDays": 90,
    "usedDays": 29,
    "daysLeft": 61,
    "stock": 0,
    "active": true,
    "lastAt": "2026-12-01",
    "spec": null,
    "taskId": "21"
  }
]
```

### 2. 物件详情

<ApiEndpoint method="GET" path="/app/supplies/{id}" />

物件详情。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 物件 ID |

#### 响应

单个物件对象。

#### 报错

- `物件不存在或已删除`

### 3. 新增物件

<ApiEndpoint method="POST" path="/app/supplies" note="更换型会顺带建一条周期事项，并把 taskId 回填到物件" />

新增物件。`replace` 与 `consume` 各读自己那组字段。

#### 请求体

| 字段           | 类型   | 必填           | 说明                                        |
| -------------- | ------ | -------------- | ------------------------------------------- |
| `title`        | string | 是             | ≤ 80 字符                                   |
| `form`         | string | 是             | `replace` / `consume`；传 `archive` 会报错  |
| `categoryCode` | string | 否             | 字典编码                                    |
| `placeCode`    | string | 否             | 位置编码                                    |
| `note`         | string | 否             | ≤ 1000 字符                                 |
| `cover`        | string | 否             | 图片地址，≤ 255 字符                        |
| `attrs`        | array  | 否             | 最多 50 项，每项 `{ label, value }`         |
| `replaceDays`  | number | `replace` 必填 | 更换间隔，1–36500                           |
| `lastAt`       | string | 否             | 上次更换日 / 购买日，空则今天，不能晚于今天 |
| `daysPerUnit`  | number | `consume` 必填 | 单件可用天数，1–36500                       |
| `stock`        | number | 否             | 初始库存，0–100000，默认 0                  |
| `spec`         | string | 否             | 规格，≤ 100 字符                            |
| `price`        | number | 否             | 首笔购买金额，可空                          |
| `channel`      | string | 否             | 首笔购买渠道，≤ 100 字符                    |

#### 响应

新建的物件对象。

#### 行为差异

- 更换型：创建后自动生成对应事项，并写一条 `replace` 流水
- 消耗型：按 `lastAt` 写两条初始流水（购买 + 开封），库存从 `stock` 起算

#### 报错

- `物件信息无效`
- `参数格式错误`
- `请选择有效的发生日期` —— `lastAt` 晚于今天

## 三、动作

动作决定剩余天数与库存，暂停期间不允许写动作。

### 1. 记录物件动作

<ApiEndpoint method="POST" path="/app/supplies/{id}/logs" />

记录一次物件动作，返回更新后的物件。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 物件 ID |

#### 请求体

| 字段      | 类型   | 必填 | 说明                                       |
| --------- | ------ | ---- | ------------------------------------------ |
| `kind`    | string | 是   | 更换型只允许 `replace`；消耗型见下方动作表 |
| `amount`  | number | 否   | 购买金额，仅 `purchase` 有意义             |
| `channel` | string | 否   | 购买渠道，≤ 100 字符                       |

#### 各动作效果

| `kind`     | 适用形态 | 效果                                           |
| ---------- | -------- | ---------------------------------------------- |
| `replace`  | 更换型   | 起算日改今天、已用归零，并给对应事项记一条完成 |
| `purchase` | 消耗型   | 库存 +1，记录金额与渠道                        |
| `open`     | 消耗型   | 库存 −1，起算日改今天                          |
| `finish`   | 消耗型   | 当前这一件用完，之后不再倒计时                 |
| `discard`  | 消耗型   | 作废当前这一件                                 |
| `note`     | 消耗型   | 只记一条流水，不改状态                         |

#### 响应

更新后的物件对象。

#### 报错

- `请先恢复物件`
- `动作无效`
- `暂无可开封库存` —— 已在用一件，或库存为 0 时开封
- `没有正在使用的物件` —— 用完 / 作废时手里没有在用件

### 2. 暂停物件

<ApiEndpoint method="POST" path="/app/supplies/{id}/pause" />

暂停物件。服务端不校验形态，前端只在更换型展示该入口；若有关联事项会一起暂停。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 物件 ID |

#### 响应

物件对象，`paused` 为 `true`。

### 3. 恢复物件

<ApiEndpoint method="POST" path="/app/supplies/{id}/resume" />

恢复物件，关联事项同步恢复。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 物件 ID |

#### 响应

物件对象，`paused` 为 `false`。

## 四、流水

按日期区间读动作流水，日历回看用。

### 1. 物件流水

<ApiEndpoint method="GET" path="/app/supply-logs" />

按日期范围读物件流水，日历回看用。

#### Query 参数

| 字段    | 类型   | 必填 | 说明                  |
| ------- | ------ | ---- | --------------------- |
| `start` | string | 是   | 起始日期 `YYYY-MM-DD` |
| `end`   | string | 是   | 结束日期 `YYYY-MM-DD` |

#### 响应

| 字段                 | 类型   | 说明                                       |
| -------------------- | ------ | ------------------------------------------ |
| `id`                 | string | 记录 ID，带 `supply-` 前缀，与事项记录区分 |
| `date` / `time`      | string | 发生日期与时刻                             |
| `title` / `category` | string | 写入时的名称与类别快照                     |
| `type`               | string | 由形态映射：更换型 `cycle`、消耗型 `once`  |
| `status`             | string | 固定 `done`                                |
| `fields`             | array  | 固定空数组                                 |
| `kind`               | string | 真实动作，如 `purchase` / `replace`        |

```json
[
  {
    "id": "supply-30",
    "date": "2026-12-30",
    "time": "09:12",
    "title": "洗面奶",
    "category": "生活 › 洗护",
    "type": "once",
    "status": "done",
    "fields": [],
    "kind": "purchase"
  }
]
```
