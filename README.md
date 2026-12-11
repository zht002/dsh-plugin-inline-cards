# DSH Inline Cards · v0.2.1 预览版

**让 DeepSeek Harness 的回复正文显示可操作的表单、图表与结构树。** 组件跟随 Markdown 围栏出现的位置，适合比较方案、展示数据和整理目录。

[![GitHub Release](https://img.shields.io/badge/v0.2.1-预览版-orange)](https://github.com/zht002/dsh-plugin-inline-cards/releases/tag/v0.2.1)
[![License MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[下载插件](https://github.com/zht002/dsh-plugin-inline-cards/releases/tag/v0.2.1) · [安装与启用](#安装与启用) · [组件一览](#组件一览) · [完整语法](docs/syntax.md)

## 三个例子

| 选择部署环境 | 查看请求趋势 | 读懂流程 |
| --- | --- | --- |
| 点击方案，调整数量并查看汇总 | 查看折线和各数据点的数值 | 用节点和箭头标出执行顺序 |

<details open>
<summary><strong>交互卡片 · 选择部署环境</strong></summary>

````markdown
```card
{"title":"选择部署环境","widgets":[
  {"type":"radio","id":"env","label":"环境","options":["开发","测试"]},
  {"type":"slider","id":"replicas","label":"实例数","min":1,"max":5,"step":1,"value":2}
]}
```
````

</details>

<details>
<summary><strong>折线图 · 三天请求数</strong></summary>

````markdown
```chart
{"type":"line","title":"请求数","labels":["周一","周二","周三"],
 "series":[{"name":"请求数","values":[12,30,22]}]}
```
````

</details>

<details>
<summary><strong>流程图 · 提交、审查、合并</strong></summary>

````markdown
```flow
a: 提交修改
b!: 代码审查
c: 合并
a -> b
b -> c : 通过
```
````

</details>

这些代码块可以复制到 DSH 中试用。交互组件由安装了插件的 DSH 渲染。

## 安装与启用

### 1. 安装

```powershell
# 从 releases 下载 .tgz，然后：
dsh plugin --profile desktop add "file:C:\你的路径\dsh-plugin-inline-cards-0.2.1.tgz"
```

### 2. 登记（这一步不能省）

打开 `%USERPROFILE%\.dsh\profiles\desktop\package.json`，在 `dsh.profile.bundles` 数组末尾加一行：

```json
"dsh-plugin-inline-cards"
```

### 3. 重启 DeepSeek Harness

重启后，让 DSH 用 `card` 围栏展示三个可选方案，检查正文是否出现可点击的卡片。

> 第 2 步为什么必须？跳过它插件会「装上了但不起作用」——围栏照旧显示成代码块，也不报错。原因写在 [docs/architecture.md](docs/architecture.md)，是三个坑里最容易踩的一个。


## 组件一览

| 语言标记 | 什么时候用 | 长什么样 |
|---|---|---|
| `card` | 让你选、让你填、让你确认 | 按钮 / 滑块 / 输入框，支持多步与本地保存 |
| `chart` | 展示趋势或对比 | 柱状 / 折线 / 饼图，鼠标停上去看数值 |
| `flow` | 讲流程、依赖、决策分支 | 方框加箭头，自动排版 |
| `mermaid` | 这个你熟悉的话直接用 | 同上，换种写法 |
| `tree` | 目录、模块、层级关系 | 点一下折叠的树 |
| `tabs` | 同一件事想看几个版本 | 几个标签页切换 |
| `timeline` | 一串事件按时间排 | 竖排时间线，状态用颜色标 |
| `callout` | 强调一段话 | 带色条和边框的提示框 |
| `data` | 就是一张表 | 干净的表格，右对齐数字 |

其它语言（`python`、`bash`…）照旧是代码块，插件不碰。

---

## Token 用量

以下是项目文档中的样例估算，实际用量取决于模型与回复内容。

- 插件本身每轮多带约 **150 token** 的说明（相当于半句话），换来它知道什么时候该用组件
- 一张卡片约等于原来那段文字的 **2 倍**
- 但**表格反而更省**：同样内容用 `data` 围栏比写 markdown 表格少约 16%
- 图片和组件渲染**不花 token**，那是本地画出来的

细节和实测数字在 [docs/tokens.md](docs/tokens.md)。

---

## 出问题了看这里

**围栏显示成一段代码，而不是组件？** 按顺序查：

1. profile 的 `package.json` 里 `dsh.profile.bundles` 有没有加那一行
2. 改完 `client.js` 后有没有按 **Ctrl+R** 刷新页面（刷新即可，不必重启应用）
3. 装的是不是新版本 —— `dsh.profile.bundles` 里改了包名以外的内容都要重启

**卡片里的字太小？** 插件跟随正文基准字号，改界面缩放会一起变。

**组件报红框？** 说明那段 JSON 写错了，框里会写原因和原文。它只影响那一块，不影响整条消息。

---

## 更多

- [docs/syntax.md](docs/syntax.md) —— 每种围栏的完整写法与示例
- [docs/architecture.md](docs/architecture.md) —— 它是怎么挂进宿主的，以及三个静默失败的坑
- [docs/tokens.md](docs/tokens.md) —— token 账本与省 token 的写法
- [CONTRIBUTING.md](CONTRIBUTING.md) —— 想改代码或加一种新组件

## 许可

MIT
