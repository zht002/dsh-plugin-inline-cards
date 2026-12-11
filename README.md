# DSH Inline Cards Next · 0.3.0 预览版

让 DeepSeek Harness 在回复正文中显示可操作的表单、SVG 图表、工程图、媒体和开发者查看器。将围栏复制到 DSH 中预览。GitHub 的 Markdown 页面负责展示示例源码。

| 可交互表单 | 图表与工程图 | 开发者查看器 |
| --- | --- | --- |
| 多步骤、校验、联动、结果摘要 | 趋势、分布、拓扑、依赖、时序 | JSON/YAML 折叠、日志筛选、HEX 查看 |

<details open>
<summary><strong>示例 · 配置部署环境</strong></summary>

````markdown
```form
{"title":"配置部署","widgets":[
  {"t":"select","i":"env","l":"环境","o":["开发","测试"],"required":true},
  {"t":"slider","i":"replicas","l":"实例数","n":1,"m":5,"v":2},
  {"t":"switch","i":"trace","l":"开启调试"}
]}
```
````

</details>

<details>
<summary><strong>示例 · 三天请求数</strong></summary>

````markdown
```chart
{"type":"area","labels":["周一","周二","周三"],"series":[{"n":"请求数","v":[12,30,22]}]}
```
````

</details>

## 组件

| 用途 | 围栏 |
| --- | --- |
| 表单与布局 | `card` `form` `grid` `row` `column` `accordion` `carousel` `card-group` `divider` `spacer` `tabs` |
| 数据与媒体 | `data` `metric` `metrics` `progress` `status` `key-value` `timeline` `callout` `image` `video` `audio` `media` |
| 图表与工程 | `chart` `flow` `mermaid` `tree` `network` `architecture` `dependency` `sequence` |
| 开发者工具 | `code` `json` `yaml` `json-viewer` `yaml-viewer` `log` `hex` `terminal` |

## 安装

```powershell
dsh plugin --profile desktop add "file:C:/你的路径/dsh-plugin-inline-cards-0.3.0-preview.5.tgz"
```

退出并重新打开 DSH。完整步骤见 [安装、升级与回滚](docs/install.md)。

## 文档

- [组件语法](docs/syntax.md) · [组件 API](docs/component-api.md) · [模块架构](docs/architecture.md)
- [兼容性](docs/compatibility.md) · [安全](docs/security.md) · [测试](docs/verification.md)
- [Token 成本](docs/tokens.md) · [性能](docs/performance.md)

## 开发

```powershell
npm ci
npm run build
npm test
npm run package
```

安装包和校验值生成于 `.tmp/release`。项目使用 MIT 许可。 [第三方许可证](docs/licenses/yaml-MIT.txt)
