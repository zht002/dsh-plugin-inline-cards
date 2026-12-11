# dsh-plugin-inline-cards

把回复正文里的 markdown 围栏渲染成可交互组件：`card` 交互表单、`chart` 图表、`flow` / `mermaid` 流程图、`tree` 结构树、`tabs` 标签页、`timeline` 时间线、`callout` 提示框、`data` 数据表。

仓库：<https://github.com/zht002/dsh-plugin-inline-cards>　安装包：releases 里的 `dsh-plugin-inline-cards-0.2.0.tgz`

回复正文里的 `card` 围栏 → 可交互卡片。位置由 markdown 决定，和图片一样内联。

## 用法

写一个语言标记为 `card` 的围栏，内容是 JSON：

    {
      "title": "选一个方案",
      "subtitle": "只在本页生效，不回传",
      "steps": [
        { "title": "第一步", "text": "说明", "widgets": [
          { "type": "radio",  "id": "plan", "label": "方案", "options": ["甲", "乙"] },
          { "type": "slider", "id": "n",    "label": "数量", "min": 1, "max": 10, "step": 1, "value": 3 },
          { "type": "text",   "id": "note", "label": "备注", "placeholder": "可留空" }
        ] },
        { "title": "第二步", "widgets": [
          { "type": "multi", "id": "extras", "label": "附加项", "options": ["x", "y"] }
        ] }
      ]
    }

控件：`radio` / `multi` / `slider` / `text`（`multiline: true` 变多行）。
多步时出现「上一步 / 下一步」，最后一步「完成」展开当前选择汇总。状态只在组件内，不回传会话。

## flow 围栏（SVG 流程图）

DSL（推荐）：

    # 标题（可选，第一行 # 开头）
    a: 输入
    b!: 判断 lang          ! 结尾标记重点节点（蓝色描边）
    a -> b
    b -> c : 是            箭头冒号后是连线标签

JSON 形式：

    { "title": "...", "nodes": [{ "id": "a", "label": "输入", "accent": false }],
      "edges": [{ "from": "a", "to": "b", "label": "是" }] }

纵向自动分层（最长路径分层，带环保护），宽度自适应容器，颜色随主题（currentColor + 半透明填充）。


## 围栏类型一览

| 语言 | 作用 | 输入 |
|---|---|---|
| `card` | 交互卡片（按钮/多选/滑块/输入、多步、本地汇总） | JSON |
| `flow` | SVG 流程图，自动分层 | DSL 或 JSON |
| `mermaid` | mermaid 常用子集（graph/flowchart）→ 同一套 SVG | mermaid 语法 |
| `chart` | 柱状 / 折线 / 饼图 | JSON |
| `tree` | 缩进结构树，可折叠 | 缩进文本 |
| `tabs` | 分段标签页 | `== 标题` 分段 |
| `timeline` | 时间线，状态着色 | `时间 | 标题 | 状态` |
| `callout` | 提示框（note/tip/warn/danger/quote） | `warn: 标题` + 正文 |

其余语言原样透传（`return children`），math / diff / 普通代码块不受影响。

### chart

    { "type": "bar|line|pie", "title": "可选",
      "labels": ["周一", "周二"],
      "series": [{ "name": "请求数", "values": [12, 30] }] }

柱/折线点/饼扇区都支持悬停：显示深色提示框（标签：数值，多系列附系列名），其余元素同时变淡；另带原生 `<title>` 兜底。

### tree

    每级 2 个空格；有子节点的行可点击折叠。

### tabs

    == 表格
    第一段内容（纯文本）
    == 图
    第二段内容

### timeline

    09:00 | 启动 | ok
    09:30 | 装插件 | warn
    10:00 | 重启 | err

### callout

    warn: 这条会重启服务
    正文若干行

## 对齐 GenUI 的新增能力（2026-12-09）

### card 新控件 + 表达式

```json
{"title":"估算","widgets":[
  {"type":"metric","label":"估算","value":{"op":"mul","args":[{"ref":"n"},20]},"unit":"单位","digits":0},
  {"type":"progress","label":"完成度","value":{"ref":"n"},"max":10},
  {"type":"badge","label":"状态","text":{"op":"if","args":[{"ref":"on"},"启用","停用"]}}
]}
```

表达式算子：`add sub mul div mod min max round abs eq ne lt lte gt gte and or not if`；`{ref:"键"}` 引用同卡片的其它控件。除零返回「不能除以零」，未知算子返回「未知运算: x」，深度 >12 返回「—」。

### data 围栏（数据表）

```json
{"title":"可选","columns":["名称","值"],"rows":[["a",1]],"align":["left","right"]}
```

### 限额（超限退化成本地错误框，不是白屏）

| 项 | 上限 |
|---|---|
| 单个围栏字节 | 65536 |
| tree 行数 | 2000 |
| chart 数据点 | 2000 |
| data 行数 | 500 |
| flow / mermaid 节点 | 200 |
| card 步数 / 单步控件 | 20 / 30 |

### 状态持久化（card）

- 键：`dsh-inline-cards:v1:<code 哈希>`，文档不同则互不串状态
- 存 `values` / `step` / `done`；控件带 `sensitive: true` 或 `inputType: "password"` 的字段**不写入**
- 页面刷新后自动恢复；卡内「重置」按钮清除本卡快照
- 无 localStorage 环境自动降级为不持久化

## 省 token 的三条约定（2026-12-09）

1. 规则只放在插件的 prompt section（约 148 tokens/轮），AGENTS.md 里只留一行指针，不重复描述。
2. 围栏内可用短键：`t`type `l`label `i`id `o`options `u`unit `d`digits `b`bind `p`placeholder `m`max `n`min `s`step `v`value，data 用 `c`columns `r`rows，chart series 用 `n`name `v`values。长键优先。实测省约 8%。
3. 真正的省法在写法：能用 `data` 表就别用 `card`；单个数值直接写文字；省略默认字段（slider 的 min/step、metric 的 digits）；正文不要复述围栏内容。

实测（cl100k 代理分词）：card 围栏 145 → 短键 133；同理 data 表与 markdown 表格相比反而更省（74 vs 88）。

## 关键机制（踩过的坑，别忘）

- 扩展点：`conversation.chat.markdown.fence`，声明是 `{ kind: "hoc", scope: "session" }`。
- **必须注册成不带 `key` 的层**。带 `key` 的条目在 session 作用域下进不了 winners；
  筛选逻辑是 `entry.options.key === entryKey ? 匹配 : 不进`，而不带 key 的层对每个围栏都参与，
  由层自己决定渲染什么。
- hoc 层的组件收到 owner props（`lang` / `code` / `streaming` / `meta`）加 `children`（内层结果）。
  非 `card` 一律 `return children`，所以 math / diff / 普通代码块完全不受影响。
- `order: -100` 让它成为最外层，先做决定再往下透传。

## 安装

已在 desktop profile 完成（依赖 + `dsh.profile.bundles` + 包内 bundle patch）：

    dsh plugin --profile desktop add file:<此目录>
    # profile 的 package.json：dsh.profile.bundles 追加 "dsh-plugin-inline-cards"

pnpm 把 `file:` 依赖复制进 profile 的 node_modules，改完源码要手动同步：

    Copy-Item client.js "$env:USERPROFILE\.dsh\profiles\desktop\node_modules\dsh-plugin-inline-cards\client.js" -Force

改完按 Ctrl+R 刷新页面即可生效，不必重启应用。

## 测试

    node .tmp/card-test.js          # 13 断言：解析、四类控件、步进、汇总
    node .tmp/card-wiring-test.js   #  9 断言：单条目、无 key、order、透传、card 分派
    node .tmp/flow-test.js          # 19 断言：DSL/JSON 解析、分层、箭头、环、分派
    node .tmp/rich-test.js          # 40 断言：chart/tree/tabs/timeline/callout/mermaid/分派