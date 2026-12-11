# 自动化与宿主验收

| 检查 | 结果 |
| --- | --- |
| v0.2.1 基线 | 10 套测试，154 条断言。 |
| 预览版单元与契约测试 | 15 套测试，292 条断言。包含原有九类围栏、注册校验、状态隔离和迁移、恶意输入、URL 与 SVG、超量降级。 |
| 浏览器 Bundle | 构建结果与提交的入口一致。校验 `package.json`、`cordis.patch.yml`，并逐字节确认归档内入口和许可证。 |
| 真实宿主 | DeepSeek Harness Desktop 0.2.2-rc.5 携带的 Web runtime，使用本地离线模型与 Edge。验证九种旧围栏及新版样例、同内容卡片隔离、媒体按需加载、失败重试、图像解码与音视频元数据、四种内置示例离线加载并实际播放、SVG 导出、320 px 窄窗口、浅色和深色下的文本对比度，以及折叠面板的键盘操作。 |
| 实际包操作 | 使用 DSH 自带 CLI，在同一测试 profile 完成 v0.2.1 安装、预览版升级、卸载与 v0.2.1 回滚，逐次重新启动宿主并验证渲染。 |

```powershell
npm ci
npm run build
npm test
npm run build:check
npm run package

$env:INLINE_BASELINE_TGZ = 'C:/安装包/dsh-plugin-inline-cards-0.2.1.tgz'
$env:INLINE_PACKAGE_TGZ = (Resolve-Path '.tmp/release/dsh-plugin-inline-cards-0.3.0-preview.5.tgz').Path
npm run test:host
```

宿主测试以临时 DSH_HOME 运行。可用 `INLINE_DSH_ROOT` 和 `INLINE_BROWSER` 指定现有安装。如果只运行 `npm run test:host`，将验证工作区 Bundle 的渲染路径。正式桌面端的安装与启用检查不依赖离线 profile。
