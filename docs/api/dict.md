# 字典

## 概要

3 个只读接口，登录后一次拉齐缓存在前端；提交事项与物件时传 `categoryCode`、`placeCode` 这类编码，展示名由服务端按字典回填。

## 一、字典

三份字典登录后一次拉齐、缓存在前端，提交事项与物件时只传编码。

### 1. 类别字典

<ApiEndpoint method="GET" path="/app/dict/profile/categories" />

事项与物件的两级类别树，只返回启用节点。

#### 请求参数

无。

#### 响应

| 字段       | 类型   | 说明                                      |
| ---------- | ------ | ----------------------------------------- |
| `id`       | number | 字典节点 ID                               |
| `code`     | string | 稳定编码，提交时用它                      |
| `label`    | string | 展示名；子节点由服务端拼成 `root › child` |
| `sort`     | number | 排序值                                    |
| `status`   | string | `0` 启用、`1` 停用                        |
| `parentId` | number | 根节点为 `null`                           |
| `children` | array  | 子节点，结构同上；叶子为空数组            |

```json
[
  {
    "id": 11,
    "code": "life",
    "label": "生活",
    "sort": 1,
    "status": "0",
    "parentId": null,
    "children": [
      {
        "id": 12,
        "code": "life_home",
        "label": "生活 › 家居",
        "sort": 1,
        "status": "0",
        "parentId": 11,
        "children": []
      }
    ]
  }
]
```

### 2. 位置字典

<ApiEndpoint method="GET" path="/app/dict/profile/places" />

位置下拉，如主卫、阳台、工位。

#### 请求参数

无。

#### 响应

| 字段     | 类型   | 说明               |
| -------- | ------ | ------------------ |
| `value`  | string | 位置编码           |
| `label`  | string | 展示名             |
| `sort`   | number | 排序值             |
| `status` | string | `0` 启用、`1` 停用 |

```json
[{ "value": "bathroom", "label": "主卫", "sort": 1, "status": "0" }]
```

### 3. 参数模板字典

<ApiEndpoint method="GET" path="/app/dict/profile/templates" />

参数模板，每个模板带一组建议字段，用于新建档案时预填参数。

#### 请求参数

无。

#### 响应

| 字段     | 类型   | 说明                                              |
| -------- | ------ | ------------------------------------------------- |
| `id`     | number | 模板 ID                                           |
| `code`   | string | 模板编码                                          |
| `label`  | string | 模板名                                            |
| `sort`   | number | 排序值                                            |
| `fields` | array  | 建议字段，元素为 `{ value, label, sort, status }` |

```json
[
  {
    "id": 1,
    "code": "digital",
    "label": "数码",
    "sort": 1,
    "fields": [{ "value": "size", "label": "尺寸", "sort": 1, "status": "0" }]
  }
]
```
