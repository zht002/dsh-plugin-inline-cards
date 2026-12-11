# DSH Inline Cards

给 DeepSeek Harness 的回复加**能点的表单、能看的图、能折的树**——它们出现在围栏原本的位置，不是一堆 JSON。

> 装之前：AI 让你选方案，你只能打字回「选 B」。
> 装之后：三个按钮，点一下就是你的答案。

## 能画什么

| 你要的 | 就写这个 |
|---|---|
| 让我选、让我填 | ```card``` ```form``` |
| 看趋势、比大小 | ```chart``` ```bar``` ```line``` ```pie``` ```area``` ```donut``` ```radar``` ```scatter``` ```gauge``` ```heatmap``` |
| 讲流程、画架构 | ```flow``` ```mermaid``` ```network``` ```architecture``` ```dependency``` ```sequence``` |
| 看结构、按时间排 | ```tree``` ```tabs``` ```timeline``` |
| 强调一段话 | ```callout``` ```note``` ```warn``` |
| 摆张表、报个指标 | ```data``` ```key-value``` ```metric``` ```progress``` ```status``` |
| 排个版 | ```grid``` ```row``` ```column``` ```accordion``` ```carousel``` ```card-group``` ```divider``` ```spacer``` |
| 看图片、音视频 | ```image``` ```video``` ```audio``` ```media``` |
| 看代码、日志、JSON、YAML | ```code``` ```terminal``` ```log``` ```json``` ```yaml``` ```hex``` |

写个围栏，语言标记填上面任意一个，内容是一小段 JSON：

```card
{"title":"选一个方案","widgets":[{"type":"radio","id":"plan","label":"方案","options":["甲","乙"]}]}
```

## 安装

1. 从 [releases](https://github.com/zht002/dsh-plugin-inline-cards/releases) 下载 `.tgz`，执行 ```dsh plugin --profile desktop add "file:…tgz"```
2. 打开 profile 的 ```package.json```，在 ```dsh.profile.bundles``` 末尾加一行 ```"dsh-plugin-inline-cards"```
3. 重启 DeepSeek Harness

**第 2 步不能省**：跳过它插件会被装上但不工作，围栏照旧显示成代码块，也不报错。

## 花多少 token

比纯文字多一点，但没你想的多。

| | 代价 |
|---|---|
| 插件说明（每轮固定） | **63 tokens**（0.2.x 版本是 148，降了 57%） |
| 一张卡片 `card` | 约纯文字的 **2 倍** |
| 一张表 `data` | 比 markdown 表格 **省 18%** |
| 一个图表 `chart` | 约等于一句话（1.08 倍） |
| 组件渲染本身 | **不花 token**，本地画出来的 |

怎么用才划算：能用表就别开卡片；单个数字直接写文字；正文别重复组件里已有的内容。

实测明细见 [docs/tokens.md](docs/tokens.md)。

## 两件事


- 每轮多约 150 token 的说明；组件渲染不花 token（本地画的）。
- 表单状态存本机，带 ```sensitive: true``` 或密码框的字段不落盘。

## 出问题

- **围栏显示成代码块** → 先查第 2 步；改过 ```client.js``` 的话按 Ctrl+R 刷新即可。
- **组件报红框** → 那段 JSON 写错了，框里会写原因和原文，不影响整条消息。

细节：[语法](docs/syntax.md) · [架构](docs/architecture.md) · [token 账本](docs/tokens.md) · [参与开发](CONTRIBUTING.md)

## 许可

MIT