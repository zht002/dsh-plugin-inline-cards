# 0.3.0-preview.6 代码审查

审查对象：`dsh-plugin-inline-cards` v0.3.0-preview.6（提交 31f302b，client.js 8861 行，src 33 个模块）
方法：三路并行只读审查（core / input+display / charts+diagrams）+ 负责人逐条复现。**下列每条均在 `tests/support/client.cjs` 上实跑验证过**，未复现的直接剔除。

## 结论

**不宜作为 0.3.0 正式版发布。** 有 1 个 P1（功能层面回归）和 7 个 P2。修掉 P1 与 P2 前三项即可发 0.4.0-rc。

## P1 — 必须修

### 1. 卡片状态持久化在真实渲染路径上完全失效

- `src/core/renderer.js:20` 只透传 `{ code, lang, defaults }`，从不传 `identity`
- `src/components/input/card.js:117` `const identity = props?.identity;` → `undefined`
- `src/core/storage.js:11` `if (!identity) return null;` → `loadCard/saveCard/clearCard` 全部空转
- 实测：点选任一选项后 `localStorage` 条目数 **0**

0.2.x 用「内容哈希」做键，是能工作的；0.3.0 改成 `sessionId/messageId/fenceId` 三元组后，宿主围栏契约不提供这三项（`docs/architecture.md` 自己也写明只给 lang/code/streaming/meta），于是整条链路静默失效。

修法：`storageKey(identity)` 在 identity 缺失时回退到内容指纹；或由 `FenceLayer` 生成一个会话级 fenceId 并透传。前者与 0.2.x 行为一致，改动约 10 行。

## P2

| # | 位置 | 问题 | 复现方式 |
|---|---|---|---|
| 2 | `text.js:11` | tabs 第一个 `==` 之前的行被静默丢弃 | 围栏首行写导语，渲染后该行消失 |
| 3 | `fields.js:22` + `card.js:35` | `type:'button'` 恒绑 `reset`：`{"type":"button","label":"提交"}` 点一下清空全部输入与本地记录 | 渲染按钮并点击 |
| 4 | `card.js:39-52` | 单选项无 `aria-checked`/`role="radiogroup"`，选中态只靠样式 | 读 DOM 属性 |
| 5 | `flow.js:122` | 有环图所有节点塌到同一行，连线穿盒；`docs/syntax.md` 却写「带环保护」 | 三节点互环，rect 全部 `y=16` |
| 6 | `engineering.js:68` | 单组环形排布时节点跑出组框 | 5 节点同组：组框 `y=20..241`，两节点在 `y=294` |
| 7 | `validator.js:18` | 控件上限按「每步」校验，实际允许 20×30=600 个 | 20 步 × 30 控件被接受 |
| 8 | `storage.js:76` | 记录超 48 KiB 时整条删除而非截断字段 | 多步长文本填满即触发（修好 P1 后立即生效） |

## P3

| # | 位置 | 问题 |
|---|---|---|
| 9 | `card.js:59` | 滑块是唯一没有可访问名的控件（同文件文本框有 `aria-label`） |
| 10 | `table.js:39/51` | `<th>` 无 `scope="col"`，`<table>` 无 `caption`，`spec.title` 渲染在表格外 |
| 11 | `extra.js:84` | `92*value/max` 先乘后除，`1e308` 溢出成 `NaN,-Infinity` |
| 12 | `flow.js:117` | 自环渲染成 `(120,36)→(24,36)` 横线穿盒 |
| 13 | `engineering.js:33` | `var(--dshic-bg, Canvas)` 全仓无定义，暗色下描边可能发白 |
| 14 | `card.js:146` → `storage.js:22` | 每次按键都 `clean()` 全量扫描并 `JSON.parse` 所有同前缀记录 |
| 15 | `card.js:119-121` | 挂载时 `initial()` 调三次，每次完整 `loadCard`（解析 + 双哈希） |
| 16 | `text.js:8` | `parseTabs` 无行数上限（`renderLines` 有 600 行封顶） |
| 17 | 仓库 | 无 CI：15 套件 292 断言 + 19.8 KB 宿主测试全靠手动 |
| 18 | 打包 | 74 个文件 197 KB，含 `src/`、`tests/`、`scripts/`、`package-lock.json` |

## 已核实剔除

- **饼图图例压图**：实测两标签、15 字标签，图例 `x=8`，扇区自 `x≈111` 起，无压叠。条件性外观问题，不计缺陷。
- **`example.com` 被替换成内置样片**：`docs/syntax.md:169` 已明确说明；代码有「内置示例」标注（`media.js:61`），属已文档化特性。

## 扎实的部分

- fuzz：48 个已注册标记 × 10 类恶意载荷（30 层嵌套 / 64 KiB 垃圾 / `__proto__` / `1e999` / 非对象根），无抛出、无原型污染，渲染节点未超 3000
- 无 XSS 面：全仓无 `innerHTML` / `dangerouslySetInnerHTML` / `eval` / `new Function`；`safeUrl` 强制 https、拒凭据、限长 2048
- 构建可复现：`node scripts/build.js` 重跑后 `client.js` 哈希不变，`--check` 退出码 0
- 宿主级测试：`scripts/host-test.mjs` 4 项通过，含已安装 DSH Web profile 实跑
- 加载契约正确：无 key 注册、`order:-100`、`immediately:true` 三处都对
- 零运行时依赖

## 建议修复顺序

1. P1 持久化回退到内容指纹（否则「刷新不丢」是假的）
2. P2-3 按钮语义（会把用户输入抹掉，风险最高）
3. P2-2 tabs 导语（静默丢内容）
4. P2-4 无障碍、P2-5/6 布局、P2-7 控件上限、P2-8 截断
5. 补 CI + 瘦身打包
---

## 复检：0.3.0 正式版（提交 bd31402）

上面所有 P1/P2 与 7 条 P3 已修，构建可复现、292 条断言全绿、宿主端到端 4/4。

### 遗留风险（本次复检新增）

| 级别 | 问题 | 证据 |
|---|---|---|
| **P2** | **8 项修复没有回归测试**：`radiogroup` / `aria-checked` / 导语 / 自环 / NaN / 截断 在 `tests/` 全 0 命中，只有「控件过多」命中 1 处。修复仅由一次性探针验证，重构即可静默回退 | `grep tests/*.cjs` |
| P3 | 单选按钮加了 `role=radio` 但没实现方向键导航，radiogroup 模式只完成一半 | `card.js` 选项按钮 |
| P3 | 内容指纹回退意味着**同一回复里两份内容相同的卡片共享状态**（0.2.x 同样如此，但 README 未说明） | `storage.js` `keyFor` |
| P3 | 超限时逐字段截断到 64 字符并加 `…`，用户看到的恢复值是截断版，界面上没有提示 | `storage.js` `fitRecord` |
| P3 | 长环会把图拉到 N 行（`settled + 1 + index`），10 节点环即 10 行高 | `flow.js` |

### 建议

1. 把复检用的 9 个探针固化成 `tests/regression-030.cjs`（约 40 行），并入 `run-all.cjs`
2. README 补两句：内容相同卡片共享状态；超长文本会被截断保存
3. 单选组补方向键（`ArrowLeft/ArrowRight` 移动焦点并切换）
