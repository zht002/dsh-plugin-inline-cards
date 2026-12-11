这个 workflow 需要 token 带 workflow scope 才能提交到 `.github/workflows/`。

启用方式：`gh auth refresh -s workflow`，然后把 `ci/github-workflow.yml` 复制到 `.github/workflows/ci.yml` 提交。
