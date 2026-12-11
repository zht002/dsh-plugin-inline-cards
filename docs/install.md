# 安装、升级与回滚

## 安装到 Windows 桌面

准备下载或构建的 `.tgz` 和同名 `.sha256` 文件。可使用 `Get-FileHash -Algorithm SHA256 <路径>` 对照校验值。

```powershell
dsh plugin --profile desktop add "file:C:/你的路径/dsh-plugin-inline-cards-0.3.0-preview.4.tgz"
```

检查 `%USERPROFILE%\.dsh\profiles\desktop\package.json` 中的 `dsh.profile.bundles` 包含 `dsh-plugin-inline-cards`。如果使用自定义 DSH_HOME，路径以其为根。退出后重新打开 DSH，使用一个带 `form` 的回复检查控件。

## 从 v0.2.1 升级

保留旧安装包，并备份 profile 的 `package.json` 与 `pnpm-lock.yaml`。执行同一条安装命令更新依赖指向。退出并重新打开 DSH。原来的九种围栏继续使用原语言标记。表单在已验证宿主中按实例维护状态，历史内容哈希快照不会迁入新表单。

## 卸载

```powershell
dsh plugin --profile desktop remove dsh-plugin-inline-cards
```

检查 `dsh.profile.bundles` 已移除插件条目。重新打开 DSH 后，插件的围栏回到标准代码块。仅需停用渲染时，也可从 `dsh.profile.bundles` 移除该项并重启，保留已安装的文件。

## 回滚到 v0.2.1

```powershell
dsh plugin --profile desktop add "file:C:/你的路径/dsh-plugin-inline-cards-0.2.1.tgz"
```

核对 `dsh.profile.bundles`，退出并重新打开 DSH，然后用 `card` 围栏验证旧组件。如果需要恢复原来的依赖来源，从备份核对原有插件路径后按相同方法重新安装。
