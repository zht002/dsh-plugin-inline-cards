# Inline Cards 模块架构

```mermaid
flowchart LR
  A[DSH Markdown 围栏槽位] --> B[renderer]
  B --> C[registry]
  B --> D[输入限制与 Schema]
  C --> E[组件]
  E --> F[主题与文本格式]
  E --> G[组件本地状态]
  G --> H[带稳定身份的可选存储]
```

已验证的宿主构建为 DeepSeek Harness Desktop 0.2.2-rc.5，提交 `3f85d888`。其 `conversation.chat.markdown.fence` 是 session 级 HOC。宿主传入 `lang`、`code`、`streaming`、`meta` 与原始代码块。插件注册一个无 key、顺序为 −100 的层。未知语言和流式生成中的围栏继续由 DSH 渲染。

| 路径 | 职责 |
| --- | --- |
| `index.js` | 注册一个简短的系统提示段 |
| `src/client.js` | 注册宿主槽位和代码块字体样式 |
| `src/core/renderer.js` | 分流、前置限制、组件边界 |
| `src/core/registry.js` | 组件契约、白名单、名称冲突检查 |
| `src/core/parser.js` · `validator.js` · `security.js` | JSON、字段校验、短键、深度与体积限制、URL 校验 |
| `src/core/state.js` · `storage.js` | 字段隔离、持久化身份、迁移、过期与容量清理 |
| `src/core/error.js` | 单围栏出错时显示降级内容 |
| `src/components/` | 布局、表单、展示、图表、工程图、查看器 |
| `src/themes/` | Light、Dark、Auto 及工程采用的样式 |
| `src/utils/` | SVG 下载与有限运算 |
| `scripts/build.js` · `package.js` | 生成浏览器 Bundle、验证清单、打包 |

宿主通过 profile 的 `dsh.profile.bundles` 找到插件。包内 `cordis.patch.yml` 插入 `inline-cards` 条目，`dsh.client.immediately` 将前端入口加入启动图。构建生成的根目录 `client.js` 继续使用 `window.__ModuleLoader__.load`，React 由宿主提供。宿主的 profile patch 无需重复插入该条目。

解析缓存只保存冻结的 JSON 与错误结果，最多 24 条。表单、图表悬停、标签页和工程图视口均由各自的 React 实例管理。当前槽位缺少稳定的消息与围栏身份，后续刷新恢复依赖宿主提供 `sessionId`、`messageId` 和 `fenceId`。单个表单内可用字段引用联动，结果可在本地查看。Markdown 回复与工具调用仍由 DSH 自身处理。
