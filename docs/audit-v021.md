# v0.2.1 基线审计

基线为仓库提交 `527e565`。工作区原先干净，在独立分支 `feature/inline-cards-v1` 上开发。Node v24.14.1 运行 `npm test`，10 套测试、154 条断言通过。

| 围栏 | 基线能力 | 主要风险 |
|---|---|---|
| card | 多步骤、本地状态、短键、表达式 | 内容哈希跨会话共享、密码显示和汇总、畸形节点、表达式求值 |
| chart | 柱状、折线、饼图 | 负值符号丢失、条件 Hook、无效数值 |
| flow / mermaid | DSL / JSON / Mermaid 子集转 SVG | 连线无硬限额、畸形边、普通对象键冲突 |
| tree | 缩进树、折叠 | 依赖行数上限，过深缩进需限制 |
| tabs | 分段文本，键盘切换 | 需要明确的分段和文本大小限制 |
| timeline / callout | 行文本状态、提示框 | 宿主主题和输入界限需一致 |
| data | JSON 表格、短键 | 行数已限制，列宽和总单元格数缺限制 |

宿主构建 `3f85d888`、DSH 0.2.2-rc.5。安装包自带源码的 `ChatView.tsx` 把围栏作为 owner 传给 `conversation.chat.markdown.fence`，以语言作为 entryKey，children 是宿主代码块。扩展点为 session 级 HOC。继续采用无 key、order -100 的层注册、bundle patch 和 `dsh.client.immediately: true`。前端入口继续由 `window.__ModuleLoader__.load` 接收，React 由宿主提供。

围栏公开数据为 lang、code、streaming、meta，缺少经过验证的 messageId 和 fenceId。在此构建中，卡片可维护实例内状态，刷新后恢复需要宿主未来提供稳定的消息与围栏身份。旧版内容哈希快照无法安全迁移归属。

隔离验证脚本使用已安装 DSH 的 Web profile 和本地确定性模型，禁止应用页面请求外部服务。后续将实际 v0.2.1 安装包加入该 profile，九种旧围栏完成真实宿主渲染复测。

本次不改宿主核心。组件解析、校验、状态与构建放在插件内。新增交互只处理本地状态或明确的剪贴板操作。
