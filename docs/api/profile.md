# 档案与身材

## 概要

7 个接口分两段：身材数据（整体读写、逐项校验范围）、档案（分页列表加增删改）。档案只存参数，不参与到期计算，和物件是两套数据。

## 一、身材数据

八项身材数据整体读写，没填过的项返回 `null`，保存时逐项校验范围。

### 1. 身材数据

<ApiEndpoint method="GET" path="/app/profile/measures" />

八项身材数据，未填过时各项为 `null`。

#### 请求参数

无。

#### 响应

| 字段       | 类型   | 说明   |
| ---------- | ------ | ------ |
| `shoulder` | number | 肩宽   |
| `chest`    | number | 胸围   |
| `waist`    | number | 腰围   |
| `hip`      | number | 臀围   |
| `thigh`    | number | 大腿围 |
| `foot`     | number | 脚长   |
| `height`   | number | 身高   |
| `weight`   | number | 体重   |

```json
{
  "shoulder": 44,
  "chest": 96,
  "waist": 78,
  "hip": 98,
  "thigh": 55,
  "foot": 245,
  "height": 190,
  "weight": 58
}
```

### 2. 保存身材数据

<ApiEndpoint method="PUT" path="/app/profile/measures/update" />

整体覆盖保存，没填的项传 `null`。

#### 请求体

| 字段       | 类型   | 必填 | 有效范围 |
| ---------- | ------ | ---- | -------- |
| `shoulder` | number | 否   | 1–200    |
| `chest`    | number | 否   | 1–300    |
| `waist`    | number | 否   | 1–300    |
| `hip`      | number | 否   | 1–300    |
| `thigh`    | number | 否   | 1–200    |
| `foot`     | number | 否   | 1–500    |
| `height`   | number | 否   | 1–250    |
| `weight`   | number | 否   | 1–300    |

#### 响应

无业务数据。

#### 报错

- `身材数据不能为空`
- `肩宽数值超出有效范围` / `胸围数值超出有效范围` … —— 逐项提示，文案为「字段名 + 数值超出有效范围」

## 二、档案

档案只存参数，分页列表可按类别与关键字筛，增删改各自独立。

### 1. 档案列表

<ApiEndpoint method="GET" path="/app/profile/archives" />

档案分页列表，可按范围、关键字、类别筛选。

#### Query 参数

| 字段           | 类型   | 必填 | 说明                                          |
| -------------- | ------ | ---- | --------------------------------------------- |
| `scope`        | string | 否   | `closet`（衣橱）/ `other`（其他）；不传为全部 |
| `keyword`      | string | 否   | 名称模糊搜索，≤ 80 字符                       |
| `categoryCode` | string | 否   | 类别编码；`__uncategorized__` 表示未分类      |
| `pageNum`      | number | 否   | 页码，从 1 起，默认 1                         |
| `pageSize`     | number | 否   | 每页条数，默认 20，最大 100                   |

#### 响应

| 字段             | 类型   | 说明                                                                 |
| ---------------- | ------ | -------------------------------------------------------------------- |
| `rows`           | array  | 档案列表，元素结构见下方「档案对象」                                 |
| `total`          | number | 命中总数                                                             |
| `pageNum`        | number | 当前页码                                                             |
| `pageSize`       | number | 每页条数                                                             |
| `categoryCounts` | array  | 分类计数 `{ categoryCode, label, count }`；只在 `scope=other` 时非空 |

**档案对象**

| 字段                        | 类型   | 说明                            |
| --------------------------- | ------ | ------------------------------- |
| `id`                        | number | 档案 ID                         |
| `title`                     | string | 名称                            |
| `categoryCode` / `category` | string | 类别编码与展示路径              |
| `placeCode` / `place`       | string | 位置编码与展示名                |
| `attrs`                     | array  | 参数，元素为 `{ label, value }` |
| `cover`                     | string | 封面图地址，可为空              |
| `note`                      | string | 备注                            |
| `createTime` / `updateTime` | string | `yyyy-MM-dd HH:mm:ss`           |

```json
{
  "rows": [
    {
      "id": 3,
      "title": "冲锋衣",
      "categoryCode": "clothing_outer",
      "category": "衣物 › 外套",
      "placeCode": "closet",
      "place": "衣柜",
      "attrs": [{ "label": "尺码", "value": "L" }],
      "cover": "https://.../c.jpg",
      "note": "",
      "createTime": "2026-12-01 10:00:00",
      "updateTime": "2026-12-20 09:12:00"
    }
  ],
  "total": 12,
  "pageNum": 1,
  "pageSize": 20,
  "categoryCounts": [{ "categoryCode": "clothing", "label": "衣物", "count": 8 }]
}
```

`categoryCounts` 用于渲染「只显示有数据的分类」tab，按字典根节点顺序输出，未分类沉底。

#### 报错

- `档案范围只能是 closet 或 other`
- `页码无效`
- `每页最多查询100条档案`
- `搜索词不能超过80个字符`

### 2. 档案详情

<ApiEndpoint method="GET" path="/app/profile/archives/{id}" />

档案详情，出参为单个档案对象（结构同列表行）。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | number | 是   | 档案 ID |

#### 报错

- `档案不存在或已删除`

### 3. 新增档案

<ApiEndpoint method="POST" path="/app/profile/archives/add" />

新增档案。

#### 请求体

| 字段           | 类型   | 必填 | 说明                                                       |
| -------------- | ------ | ---- | ---------------------------------------------------------- |
| `title`        | string | 是   | 1–80 字符                                                  |
| `categoryCode` | string | 否   | 字典编码，服务端回填展示名                                 |
| `placeCode`    | string | 否   | 位置编码，服务端回填展示名                                 |
| `cover`        | string | 否   | 图片地址，≤ 255 字符                                       |
| `note`         | string | 否   | ≤ 1000 字符                                                |
| `attrs`        | array  | 是   | 至少一项有值，最多 50 项；每项 `label` ≤ 80、`value` ≤ 500 |

#### 响应

新建档案的完整对象。

#### 报错

- `名称不能为空且不能超过80个字符`
- `档案至少填一项参数`
- `参数不能超过50项`
- `参数名称或数值过长`

### 4. 修改档案

<ApiEndpoint method="PUT" path="/app/profile/archives/update/{id}" />

修改档案，请求体同新增（整体覆盖）。类别、位置编码未变时沿用原展示名。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | number | 是   | 档案 ID |

#### 响应

修改后的档案对象。

#### 报错

- `档案不存在或已删除`

### 5. 删除档案

<ApiEndpoint method="DELETE" path="/app/profile/archives/delete/{id}" />

软删除档案，数据不再出现在列表与详情。

#### 路径参数

| 字段 | 类型   | 必填 | 说明    |
| ---- | ------ | ---- | ------- |
| `id` | number | 是   | 档案 ID |

#### 响应

无业务数据。

#### 报错

- `档案不存在或已删除`
