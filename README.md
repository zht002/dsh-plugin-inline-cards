# dsh-plugin-inline-cards

把回复正文里的 markdown 围栏渲染成可交互组件。装好之后写：

````
```card
{"title":"选择","widgets":[{"type":"radio","id":"p","label":"方案","options":["甲","乙"]}]}
```
````

出现的就是一张能点、能填、刷新不丢的卡片，而不是一段 JSON。

- 仓库：<https://github.com/zht002/dsh-plugin-inline-cards>
- 安装包：releases 里 `dsh-plugin-inline-cards-0.2.1.tgz`
- 许可证：MIT

## 围栏速查

| 语言标记 | 作用 | 一句话示例 |
|---|---|---|
| `card` | 交互表单：单选/多选/滑块/输入/metric/progress/badge，多步 + 汇总 | `{"title":"选","widgets":[...]}` |
| `chart` | 柱/折线/饼，悬停与键盘读数 | `{"labels":["一"],"series":[{"values":[3]}]}` |
| `flow` | 流程图，自动分层 | `a: 输入` / `a -> b : 是` |
| `mermaid` | graph/flowchart 常用写法 | `A[开始] --> B[结束]` |
| `tree` | 结构树，可折叠 | 每级 2 空格缩进 |
| `tabs` | 标签页，多视角 | `== 标题` 分段 |
| `timeline` | 时间线，状态着色 | `09:00 \| 启动 \| ok` |
| `callout` | 提示框，五种样式 | `warn: 标题` + 正文 |
| `data` | 数据表，支持对齐 | `{"c":["名"],"r":[[1]]}` |

其余语言原样透传给宿主的代码块渲染器，本插件不接管。

## 安装

```powershell
# 1) 装进 profile（tgz 或解压后的目录都行）
dsh plugin --profile desktop add "file:C:\path\to\dsh-plugin-inline-cards-0.2.1.tgz"

# 2) 登记为 bundle —— 必须做，否则客户端模块不会被挂载
#    编辑 %USERPROFILE%\.dsh\profiles\desktop\package.json：
#    dsh.profile.bundles 追加 "dsh-plugin-inline-cards"

# 3) 重启 DSH
```

为什么第 2 步不能省、为什么包内的 `dsh.client` 必须带 `immediately: true`，见 [docs/architecture.md](docs/architecture.md)。

## 文档

- [docs/syntax.md](docs/syntax.md)：每种围栏的完整语法与最小示例
- [docs/architecture.md](docs/architecture.md)：宿主扩展点、加载链路、三个必须踩对的细节
- [docs/tokens.md](docs/tokens.md)：实测 token 成本与省 token 的写法
- [CONTRIBUTING.md](CONTRIBUTING.md)：本地开发、测试、把改动同步进 profile

## 限额

| 项 | 上限 | 超限行为 |
|---|---|---|
| 单个围栏字节 | 65536 | 本地错误框 |
| tree 行数 | 2000 | 同上 |
| chart 数据点 | 2000 | 同上 |
| data 行数 | 500 | 同上 |
| flow / mermaid 节点 | 200 | 同上 |
| card 步数 / 单步控件 | 20 / 30 | 同上 |

组件抛错由 `FenceBoundary` 接住，降级成错误框并附原文前 300 字，不影响整条消息。

## 持久化

`card` 的状态存在 `localStorage`，键为 `dsh-inline-cards:v1:<code 哈希>`：

- 刷新页面自动恢复，卡内「重置」清除本卡快照
- 控件带 `sensitive: true` 或 `inputType: "password"` 的字段**不写入**
- 哈希按内容算，两份内容相同的卡片会共享状态（宿主的围栏契约不提供消息身份）

## 无障碍

- `chart`：柱 / 折线点 / 扇区均 `tabIndex=0` + `aria-label`，focus 出提示、点击可切换，触摸屏可用
- `tree`：`role=treeitem`、`Enter/Space` 折叠、`←/→` 展开收起
- `tabs`：`role=tablist/tab/tabpanel`、`aria-selected`、roving tabindex

## 开发

```powershell
node tests/run-all.cjs     # 10 个套件 / 154 条断言
```

改完源码要同步进 profile 再刷新页面，步骤见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可

MIT
