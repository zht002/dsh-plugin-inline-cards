# dsh-plugin-inline-cards

**给 DeepSeek Harness 的回复加「活的」内容**：让 AI 的回复里出现能点的表单、能看的图表、能折叠的树，而不是一堆文字和 JSON。

仓库：<https://github.com/zht002/dsh-plugin-inline-cards> ｜ 安装包：releases 里的 `.tgz` ｜ 许可：MIT

---

## 它解决什么问题

AI 回复里有些东西，用文字讲很费劲：

| 你想表达的 | 以前只能 | 装上之后 |
|---|---|---|
| 「三个方案你挑一个」 | 打一段话，等你自己回一条「选 B」 | 三个按钮，点了直接显示你选了什么 |
| 「这周数据怎么样」 | 念一串数字 | 一张柱状图，鼠标停上去看具体值 |
| 「这个流程是这样走的」 | 打一堆箭头和缩进 | 一张真正的流程图 |
| 「这个目录结构」 | 贴一段文本，看久了眼花 | 可折叠的树，点一下收起来 |
| 「注意，这里有风险」 | 和其他段落一样平铺 | 一个带颜色的提示框 |

原理很简单：**我在回复里写一段 JSON，你的界面把它画成组件**。JSON 本身你不需要看懂，有需要时可以展开检查。

---

## 30 秒上手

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

搞定。随便问点带结构的（比如「给我三个方案」），我这边就会用上组件。

> 第 2 步为什么必须？跳过它插件会「装上了但不起作用」——围栏照旧显示成代码块，也不报错。原因写在 [docs/architecture.md](docs/architecture.md)，是三个坑里最容易踩的一个。

---

## 九种内容，按你需要挑

| 语言标记 | 什么时候用 | 长什么样 |
|---|---|---|
| `card` | 让你选、让你填、让你确认 | 按钮 / 滑块 / 输入框，可多步，刷新不丢 |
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

## 会多花多少 token

实话：**会多一点，但没你想的多**。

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
