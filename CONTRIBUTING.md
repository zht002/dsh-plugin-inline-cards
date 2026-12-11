# 参与开发

## 结构

```
index.js           宿主半体：注册 prompt section（约 148 tokens/轮）
client.js          浏览器半体：全部组件、表达式、持久化、样式
cordis.patch.yml   bundle 层，插入插件行
tests/             10 个套件，154 条断言（node:test 风格但手写断言，无需依赖）
```

`client.js` 是手写的 ES5 风格 + `React.createElement`，没有构建步骤 —— 浏览器直接加载，改完即生效（同步进 profile 后）。

## 测试

```powershell
node tests/run-all.cjs
```

每个套件用假的 `React`（`createElement` 返回普通对象）和假的 hook 状态机渲染组件树，再对树做断言。不依赖 jsdom。

写法约定：

- 组件内只用 `React.createElement`，不写 JSX（没有构建）
- 状态只用 `React.useState`，不用 `useEffect`（持久化在 setter 里同步写）
- 任何用户输入都不信任：先 `parse` 再校验，失败必须走 `errBox`

## 同步进 profile

pnpm 对 `file:` 依赖是复制而非软链，改完源码必须手动同步：

```powershell
$dst = "$env:USERPROFILE\.dsh\profiles\desktop\node_modules\dsh-plugin-inline-cards"
Copy-Item client.js "$dst\client.js" -Force
Copy-Item index.js  "$dst\index.js"  -Force
# client.js 改完按 Ctrl+R；index.js 改完要重启 DSH
```

## 新增一种围栏

1. 写组件：`function Foo(props)`，读 `props.code`，非法输入返回 `errBox(...)`
2. 在 `FENCES` 里登记：`foo: Foo`
3. 加进限额检查（若它有规模上限）
4. 写一个 `tests/foo-test.cjs`，在 `run-all.cjs` 里自动会被发现
5. 更新 `docs/syntax.md` 与 README 的速查表

## 提交

提交信息用 `feat:` / `fix:` / `docs:` / `chore:` 前缀。改动行为必须带测试，只改文档可以不带。
