# 事项

## 概要

9 个接口分四段：类型与结构（五种类型、返回结构）、增删改查、动作与状态（完成、跳过、暂停、恢复）、记录（按日期回看）。类型一旦定下不可改。

## 一、类型与结构

五种类型决定必填字段与推算方式，所有接口返回同一份事项结构。

### 1. 五种类型

| 类型   | `type`      | 必填规则字段                    | 一轮的判定                    |
| ------ | ----------- | ------------------------------- | ----------------------------- |
| 周期性 | `cycle`     | `cycleDays`，可选 `firstDate`   | 距上次完成满 N 天到期         |
| 频次性 | `frequency` | `quotaPeriod`、`quotaTarget`    | 今天 / 本周 / 本月完成够 N 次 |
| 累计型 | `total`     | `totalTarget`、`totalUnit`      | 累计值达到目标即结束          |
| 提醒   | `remind`    | 可选 `remindDate`、`remindTime` | 到点提醒一次，记完即完成      |
| 一次性 | `once`      | `deadline`                      | 截止日前完成一次              |

### 2. 数据结构：事项对象

详情与列表都返回同一结构，倒计时、额度、进度全部由服务端算好，前端不再算天数。

**通用字段**

| 字段                        | 类型    | 说明                                                                   |
| --------------------------- | ------- | ---------------------------------------------------------------------- |
| `id`                        | string  | 事项 ID                                                                |
| `title`                     | string  | 名称                                                                   |
| `type`                      | string  | 见上方类型表                                                           |
| `categoryCode` / `category` | string  | 类别编码与展示路径，如 `生活 › 家居`                                   |
| `note` / `cover`            | string  | 备注、封面地址                                                         |
| `fields`                    | array   | 定义级自定义字段，元素为 `{ label, value, unit? }`                     |
| `paused`                    | boolean | 是否暂停                                                               |
| `completed`                 | boolean | 一次性、提醒型做完后为 `true`                                          |
| `createdAt`                 | string  | 创建日期                                                               |
| `lastDone`                  | string  | 上次完成日期，无则缺省                                                 |
| `lastLog`                   | object  | 上次执行 `{ at, fields }`                                              |
| `doneAt`                    | string  | 今天完成的时刻 `HH:mm`，有值即归入「今天已完成」                       |
| `stateLabel`                | string  | 状态文案：`逾期 3 天` / `今天到期` / `还剩 5 天` / `已完成` / `已暂停` |
| `cycleLabel`                | string  | 列表摘要：`每 7 天` / `2/3 次` / `62/100 km`                           |
| `supplyId`                  | string  | 与更换型物件一对一时的物件 ID                                          |

**按类型追加**

| 字段                                   | 类型            | 适用类型                  | 说明                                         |
| -------------------------------------- | --------------- | ------------------------- | -------------------------------------------- |
| `cycleDays`                            | number          | `cycle`                   | 间隔天数                                     |
| `firstDate`                            | string          | `cycle`                   | 首次日期                                     |
| `cycle`                                | string          | `cycle`                   | 规则全文，如「每 7 天」                      |
| `totalDays`                            | number          | `cycle`                   | 本轮总天数                                   |
| `nextDue` / `daysLeft`                 | string / number | `cycle`、`once`、`remind` | 下次到期日、剩余天数（负数即逾期）           |
| `periodStart` / `periodEnd`            | string          | `frequency`、`once`       | 本轮起止日期                                 |
| `quotaPeriod` / `quotaTarget`          | string / number | `frequency`               | 周期口径（今天 / 本周 / 本月）、目标次数     |
| `quota`                                | object          | `frequency`               | 本轮进度 `{ done, target, period, resetAt }` |
| `progress`                             | object          | `total`                   | 累计进度 `{ value, target, unit }`           |
| `totalTarget` / `totalUnit`            | number / string | `total`                   | 目标值与单位                                 |
| `deadline`                             | string          | `once`                    | 截止日期                                     |
| `remindDate` / `remindTime` / `remind` | string          | `remind`                  | 提醒日期、时刻与合并文案 `日期 时刻`         |

## 二、增删改查

列表按状态与日期筛；新增时类型定死，之后只改其余字段。

### 1. 事项列表

<ApiEndpoint method="GET" path="/app/tasks" />

当前用户全部事项。

#### 请求参数

无。

#### 响应

事项对象数组，结构见上方「数据结构」。

```json
[
  {
    "id": "21",
    "title": "换牙刷",
    "type": "cycle",
    "categoryCode": "life_home",
    "category": "生活 › 家居",
    "note": "",
    "cover": "",
    "fields": [],
    "paused": false,
    "createdAt": "2026-12-01",
    "completed": false,
    "cycleDays": 90,
    "firstDate": "2026-12-01",
    "totalDays": 90,
    "cycle": "每 90 天",
    "cycleLabel": "每 90 天",
    "nextDue": "2027-03-01",
    "daysLeft": 61,
    "stateLabel": "还剩 61 天",
    "supplyId": "7"
  }
]
```

### 2. 事项详情

<ApiEndpoint method="GET" path="/app/tasks/{id}" />

单条事项详情。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 事项 ID |

#### 响应

单个事项对象。

#### 报错

- `事项不存在或已删除`

### 3. 新增事项

<ApiEndpoint method="POST" path="/app/tasks" />

新增事项。服务端只校验 `type` 对应的字段组，其余字段忽略。

#### 请求体

| 字段           | 类型   | 必填             | 说明                                                |
| -------------- | ------ | ---------------- | --------------------------------------------------- |
| `title`        | string | 是               | ≤ 80 字符                                           |
| `type`         | string | 是               | `cycle` / `frequency` / `total` / `remind` / `once` |
| `categoryCode` | string | 否               | 字典编码，无效时报错                                |
| `note`         | string | 否               | ≤ 1000 字符                                         |
| `cover`        | string | 否               | 图片地址，≤ 255 字符                                |
| `fields`       | array  | 否               | 最多 50 项，每项 `{ label, value, unit? }`          |
| `cycleDays`    | number | `cycle` 必填     | 1–36500                                             |
| `firstDate`    | string | 否               | `cycle` 首次日期，空则取今天                        |
| `quotaPeriod`  | string | `frequency` 必填 | `今天` / `本周` / `本月`                            |
| `quotaTarget`  | number | `frequency` 必填 | 1–100                                               |
| `totalTarget`  | number | `total` 必填     | 正数，精度 ≤ 14 位、小数 ≤ 4 位                     |
| `totalUnit`    | string | `total` 必填     | ≤ 30 字符                                           |
| `deadline`     | string | `once` 必填      | `YYYY-MM-DD`                                        |
| `remindDate`   | string | 否               | `remind` 提醒日期，空则今天                         |
| `remindTime`   | string | 否               | `remind` 提醒时刻，空则 `09:00`                     |

#### 响应

新建的事项对象。

#### 报错

- `请填写事项名称和类型`
- `请输入有效的整数`
- `请选择周期`
- `每轮次数不能超过100`
- `请输入有效的正数`
- `请选择有效日期`
- `请选择有效时间`
- `请选择有效的事项类别`
- `字段数量超出范围` / `请填写字段名称`

### 4. 修改事项

<ApiEndpoint method="PUT" path="/app/tasks/{id}" />

修改事项，请求体同新增。

::: warning 两处不可改
`type` 不能改，传了不同值会报错；`firstDate` 不传则保留原值。
:::

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 事项 ID |

#### 响应

修改后的事项对象。

#### 报错

- `已创建事项不能修改类型`
- `事项不存在或已删除`

### 5. 删除事项

<ApiEndpoint method="DELETE" path="/app/tasks/{id}" />

软删除事项，历史记录保留。

::: warning 与物件的关联不会清
若事项是某更换型物件的对应事项，物件的 `taskId` 不会被清空，只是物件详情里那行入口随之消失。
:::

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 事项 ID |

#### 响应

无业务数据。

#### 报错

- `事项不存在或已删除`

## 三、动作与状态

记一次完成或跳过，也可以把事项暂停、恢复；暂停期间不接受动作。

### 1. 完成或跳过

<ApiEndpoint method="POST" path="/app/tasks/{id}/logs" />

记录一次完成或跳过。`requestId` 做幂等：重复提交同一 `requestId` 直接返回当前详情。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 事项 ID |

#### 请求体

| 字段         | 类型   | 必填 | 说明                                             |
| ------------ | ------ | ---- | ------------------------------------------------ |
| `kind`       | string | 是   | `done` 完成 / `skipped` 跳过（仅周期事项可跳过） |
| `requestId`  | string | 是   | 前端生成的唯一串，≤ 80 字符                      |
| `fields`     | array  | 否   | 本次执行字段，仅 `done` 计入                     |
| `valueDelta` | number | 否   | 累计型本次增量，默认 1，须为正数                 |

#### 响应

更新后的事项对象。

#### 报错

- `请先恢复事项`
- `事项已完成` —— 一次性 / 提醒型已有记录
- `仅周期事项支持跳过`
- `记录参数错误`
- `记录请求已使用` —— 同一 `requestId` 已用在另一事项

### 2. 暂停事项

<ApiEndpoint method="POST" path="/app/tasks/{id}/pause" />

暂停事项，剩余天数冻结。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 事项 ID |

#### 响应

事项对象，`paused` 为 `true`。

#### 报错

- `事项不存在或已删除`

### 3. 恢复事项

<ApiEndpoint method="POST" path="/app/tasks/{id}/resume" />

恢复事项。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | string | 是   | 事项 ID |

#### 响应

事项对象，`paused` 为 `false`。

## 四、记录

按日期区间回看完成与跳过的记录，日历视图只用这一条。

### 1. 事项记录

<ApiEndpoint method="GET" path="/app/task-logs" />

按日期范围读事项记录，日历回看用。与更换型物件关联的事项记录会被跳过，避免与物件流水重复。

#### Query 参数

| 字段    | 类型   | 必填 | 说明                                   |
| ------- | ------ | ---- | -------------------------------------- |
| `start` | string | 是   | 起始日期 `YYYY-MM-DD`                  |
| `end`   | string | 是   | 结束日期 `YYYY-MM-DD`，跨度最多 366 天 |

#### 响应

| 字段            | 类型   | 说明                           |
| --------------- | ------ | ------------------------------ |
| `id`            | string | 记录 ID                        |
| `date` / `time` | string | 发生日期与时刻                 |
| `title`         | string | 写入时的名称快照               |
| `type`          | string | 事项类型                       |
| `category`      | string | 写入时的类别快照               |
| `status`        | string | `done` 已完成 / `skipped` 跳过 |
| `fields`        | array  | 当次执行字段                   |

```json
[
  {
    "id": "88",
    "date": "2026-12-30",
    "time": "09:12",
    "title": "浇花",
    "type": "cycle",
    "category": "生活 › 植物",
    "status": "done",
    "fields": [{ "label": "用量", "value": "200", "unit": "ml" }]
  }
]
```

#### 报错

- `日期范围无效`
