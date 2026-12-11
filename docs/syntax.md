# 语法参考

所有围栏都是 JSON 或纯文本，不执行代码。任何解析失败都会退化成一张本地错误框，附原因与原文片段。

## card —— 交互表单

```card
{
  "title": "可选标题",
  "subtitle": "可选副标题",
  "steps": [
    {
      "title": "第一步",
      "text": "说明文字，行首 - 会渲染成圆点条目",
      "widgets": [
        { "type": "radio",    "id": "p", "label": "方案", "options": ["甲", "乙"] },
        { "type": "multi",    "id": "t", "label": "标签", "options": ["前", "后"] },
        { "type": "slider",   "id": "n", "label": "数量", "min": 1, "max": 20, "step": 1, "value": 3 },
        { "type": "text",     "id": "m", "label": "备注", "placeholder": "可留空" },
        { "type": "metric",   "label": "估算", "value": { "op": "mul", "args": [{ "ref": "n" }, 20] }, "unit": "单位" },
        { "type": "progress", "label": "进度", "value": { "ref": "n" }, "max": 20 },
        { "type": "badge",    "label": "状态", "text": { "op": "if", "args": [{ "op": "gt", "args": [{ "ref": "n" }, 10] }, "超", "正常"] } }
      ]
    }
  ]
}
```

多步时出现「上一步 / 下一步」，末步「完成」展开当前选择。当前 DSH 构建按渲染实例保存状态。可用 `theme` 选择 `light`、`dark` 或默认的 `auto`。

### 表达式

`value` / `text` 可写 `{ref:"键"}` 或 `{op,args}`：

| 类别 | 算子 |
|---|---|
| 算术 | `add sub mul div mod min max round abs` |
| 比较 | `eq ne lt lte gt gte`（`eq/ne` 严格比较） |
| 逻辑 | `and or not`（短路） |
| 分支 | `if(cond, a, b)` |

除零返回「不能除以零」，未知算子返回「未知运算: x」，嵌套超 12 层返回「—」。

### 短键

为省 token 可用：`t`type `l`label `i`id `o`options `u`unit `d`digits `b`bind `p`placeholder `m`max `n`min `s`step `v`value。长键优先，可混用。

## chart —— 图表

```chart
{ "type": "bar", "title": "可选", "labels": ["一", "二"], "series": [{ "name": "构建", "values": [4, 7] }] }
```

`type` 支持 `bar`（默认）、`line`、`pie`、`radar`、`scatter`、`area`、`gauge`、`heatmap`、`donut`。九种图也能用同名围栏。悬停、键盘 focus、点击切换都能读数；图例在系列多于一个或带 `name` 时出现。

## flow —— 流程图

```flow
# 标题（可选，首行 # 开头）
a: 输入
b!: 判断        ! 结尾标记重点节点
a -> b
b -> c : 是     冒号后是连线标签
```

也可写成 JSON：`{"nodes":[{"id":"a","label":"输入"}],"edges":[{"from":"a","to":"b"}]}`。纵向自动分层，带环保护。

## mermaid —— 兼容写法

```mermaid
graph TD
  A[开始] -->|是| B{判断}
  B --> C[结束]
```

支持 `graph` / `flowchart` 的方括号、圆括号、花括号节点与带标签连线，翻译成同一套 SVG。

## tree —— 结构树

```tree
src/
  index.js
  util/
    a.js
README.md
```

每级 2 个空格（Tab 按 2 空格算）。有子节点的行可点击折叠，键盘 `Enter/Space` 折叠、`←/→` 收起展开。

## tabs —— 标签页

```tabs
== 表格
第一段内容（纯文本，行首 - 出圆点）
== 图
第二段内容
```

`←/→/Home/End` 切换。

## timeline —— 时间线

```timeline
09:00 | 启动 | ok
09:30 | 装插件 | warn
10:00 | 重启 | err
```

状态 `ok/done/pass` 绿、`warn/wip` 琥珀、`err/fail/error` 红，其余蓝。缺省第三列则不显示状态标签。

## callout —— 提示框

```callout
warn: 标题
正文若干行
```

首行类型取 `note` / `tip` / `warn` / `danger` / `quote`，冒号后是标题；其余为正文。

## data —— 数据表

```data
{ "title": "可选", "columns": ["能力", "边界"], "rows": [["块体积", "64 KiB"]], "align": ["left", "right"] }
```

短键：`c`columns `r`rows。`align` 取 `left` / `right` / `center`，缺省左对齐。

## form 与输入控件

`form` 沿用 `card` 的外层结构。单步用 `widgets`，多步用 `steps[].widgets`。

| 控件 | 字段和行为 |
| --- | --- |
| `checkbox` · `switch` | `value` 取 true 或 false。必填时需勾选。 |
| `select` · `dropdown` | `options` 接受标量或 `{label,value}`。 |
| `date` | `value`、`min`、`max` 使用 `YYYY-MM-DD`。 |
| `number` | 支持 `min`、`max`、`step` 和数值默认值。 |
| `textarea` | 多行文本，最多 4,096 字符。 |
| `button` | 显示 `label`，点击清空当前表单。 |
| `radio` · `multi` · `slider` · `text` | 保留原有写法，加 `required:true` 启用必填。 |

需要联动时用 `id` 标记输入，再让表单中的 `metric`、`progress`、`badge` 用 `ref` 读值。密码写作 `{"type":"text","inputType":"password","id":"password"}`。

## 布局

```grid
{"title":"两个视图","columns":2,"children":[
  {"type":"accordion","children":[{"title":"摘要","text":"展开查看"}]},
  {"type":"row","children":[{"type":"text","text":"开发"},{"type":"text","text":"测试"}]}
]}
```

支持 `grid`、`row`、`column`、`accordion`、`carousel`、`card-group`、`divider`、`spacer`。布局项接受字符串，或含 `type`、`title`、`text`、`children` 的对象。列数取 1–6，组件窄屏时自动换行。分隔线使用空对象，留白可用 `{"size":16}`。每组最多 24 项，整体最多 120 项、10 层。

## 指标、键值与媒体

| 围栏 | 示例 JSON |
| --- | --- |
| `metric` | `{"label":"耗时","value":42,"unit":"ms"}` |
| `metrics` | `{"items":[{"label":"耗时","value":42},{"label":"请求","value":16}]}` |
| `progress` | `{"label":"进度","value":20,"max":40}` |
| `status` | `{"label":"审核","value":"通过","status":"ok"}` |
| `key-value` | `{"values":{"服务":"API","重试":2}}` |
| `image` · `video` · `audio` | `{"src":"https://example.com/item","alt":"附件","title":"预览"}` |
| `media` | `{"type":"image","src":"https://example.com/item.png","alt":"附件"}` |

`data` 可以加 `"filter":true` 显示本地搜索。`metric` 等展示围栏支持主题。

媒体需要可直接访问的 HTTPS 文件地址。表格中的 `example.com` 是教学示例，点击「加载内置示例」即可离线查看对应的图片、视频或音频。普通媒体链接在点击加载后才发出请求。音频和视频加载元数据后显示播放器，播放由用户控制。加载失败或超时可重试。

`media` 支持显式 `type`，如 `"image"` 或 `"image/png"`。省略 `type` 时，插件根据 URL 路径里的常见文件后缀选择图片、视频或音频。没有明确后缀的地址应填写类型。

## 扩展图表

| 图种 | 数据 |
| --- | --- |
| `bar` · `line` · `area` | 标签与一个或多个数值系列，支持有符号数据。 |
| `pie` · `donut` | 标签与首个数值系列，环形图数据为非负数。 |
| `radar` | 3–24 个轴标签，每个系列为同长度非负数值。 |
| `scatter` | 每个系列的 `values` 为 `[[x,y],[x,y]]`。 |
| `heatmap` | 行来自系列，列来自标签。 |
| `gauge` | `{"value":65,"min":0,"max":100}`。 |

图表允许最多 2,000 个数据点和 24 个系列。支持导出 SVG。各图种根据密度显示轴标签、数据提示和图例。

## 工程图

```architecture
{"title":"请求链路","nodes":[
  {"id":"ui","label":"界面","type":"client","group":"客户端"},
  {"id":"db","label":"存储","type":"storage","group":"后端"}
],"edges":[["ui","db","读取"]],"interactive":true}
```

`network`、`architecture` 和 `dependency` 使用同一 JSON 字段。也可用 `{"from":"ui","to":"db","label":"读取"}` 表示连线。`sequence` 将节点顺序视为参与者顺序、连线顺序视为消息顺序。缩放按钮始终可用，`interactive:true` 开启拖动画布。最多 64 个节点、140 条边，时序图最多 16 个参与者。`mermaid` 继续识别 `graph` / `flowchart` 子集及 `subgraph` 分组标签。

## 开发者查看器

| 围栏 | 输入和操作 |
| --- | --- |
| `code` · `terminal` | 纯文本，可搜索、展开或复制。 |
| `json` · `json-viewer` | JSON，可切换树视图和格式化文本。 |
| `yaml` · `yaml-viewer` | YAML，可切换树视图和原文。 |
| `log` | 纯文本行或 `[{"level":"warn","message":"重试"}]`，可按级别筛选，最多 500 行。 |
| `hex` | 用空白分隔的成对十六进制字符，展示偏移、字节和 ASCII，最多 8,192 字节。 |
