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

多步时出现「上一步 / 下一步」，末步「完成」展开当前选择。状态存 `localStorage`，刷新恢复。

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

`type` 取 `bar`（默认）/ `line` / `pie`。悬停、键盘 focus、点击切换都能读数；图例在系列多于一个或带 `name` 时出现。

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
