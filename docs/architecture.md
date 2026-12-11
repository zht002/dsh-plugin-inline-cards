# 架构说明

## 一、扩展点是什么

宿主（DSH 0.2.2-rc.5）把消息正文里的每个 fenced code block 交给一个「hoc slot」：

```
对话流 → renderCode(fence) → renderSlot('conversation.chat.markdown.fence', fence, { entryKey: fence.lang, children: <默认代码块> })
```

槽位声明为 `{ kind: 'hoc', scope: 'session' }`。本插件注册一层进去，拿到整条围栏的控制权：认领的语言自己渲染，其余把 `children` 原样返回。

## 二、三个必须踩对的细节

### 1. 注册层不能带 `key`

槽位的层筛选逻辑大致是：

```js
winners.filter(e => e.options.key === undefined
  ? !exactIds.has(e.options.id)      // 无 key 的层对所有围栏生效
  : e.options.key === entryKey)      // 带 key 的层只对同 key 生效
```

带 `key: 'card'` 注册时，在 session 作用域下这个条目进不了 winners —— 现象是围栏静默退回代码块，不报错。正确写法：

```js
ctx.slots.register({ name: 'conversation.chat.markdown.fence', id: '.../fence/layer', order: -100 }, Layer)
```

`order: -100` 让本层成为最外层，先判断再往下透传。

### 2. 包必须作为 bundle 挂载

往用户层 `cordis.patch.yml` 写一条 `- insert:` **不够**：客户端模块是由宿主 loader 的条目树推导出来的，只有 `dsh.profile.bundles` 里登记的包才会进 boot 图。

```json
// profile 的 package.json
{ "dsh": { "profile": { "bundles": ["...", "dsh-plugin-inline-cards"] } } }
```

包内自带 `cordis.patch.yml` 负责把插件行插进树里，所以**不要再往用户层重复写同一条**，否则同一 id 挂两次。

### 3. `dsh.client.immediately` 必须为 true

客户端 bundle 默认惰性加载，等不到触发时机就不会被拉取 —— 表现同样是「围栏还是代码块」。带上它才会在启动时进入立即层：

```json
{ "dsh": { "client": { "platform": "web", "immediately": true, "inject": ["@deepseek-ai/dsh-client-ui-chat"] } } }
```

## 三、加载链路

```
profile 的 dsh.profile.bundles
  → 包内 cordis.patch.yml 插入插件行
    → 宿主 loader 挂载（index.js 的 apply 执行）
      → 前端 boot 图扫到 dsh.client（靠 immediately）
        → 浏览器执行 client.js（window.__ModuleLoader__.load）
          → apply(ctx) 注册到 conversation.chat.markdown.fence
            → 围栏渲染
```

任何一环断掉都表现为「围栏显示成代码块」，这是本插件排障成本最高的地方。

## 四、其他宿主面

| 面 | 用途 |
|---|---|
| `ctx.systemPrompt.section({name, order, text})` | 注入围栏使用规则（约 148 tokens/轮），随插件生命周期注销 |
| 注入 `<style id="dsh-inline-cards-code-font">` | 把 `[class*="_markdown_"] pre` 的字号提到 `1em`，不影响终端等其他 `pre` |
| `FenceBoundary`（组件内错误边界） | 单个围栏抛错只降级自己，不牵连整条消息 |

## 五、做不到的事

- **按消息身份隔离状态**：围栏契约只给 `lang/code/streaming/meta`，没有 messageId，所以持久化只能按内容哈希。
- **提交消息 / 调工具 / 开链接**：这些要宿主注入 session 队列、MCP 授权、链接确认能力，纯客户端围栏层拿不到。
- **替换正文 Markdown 的其他部分**：表格、代码高亮、数学公式由宿主渲染，插件只接管围栏。
