# 组件 API

随源码构建受信任组件时，可从 `src/client.js` 导入 `registerComponent(definition)`。函数返回注销回调。名称采用小写字母开头，允许数字与连字符，最多 32 个字符。每份定义包括以下字段。

| 字段 | 用法 |
| --- | --- |
| `name` | Markdown 围栏语言名，要求唯一 |
| `version` | 大于零的整数组件契约版本 |
| `schema.validate(code)` | 返回布尔值，声明组件接受哪些输入 |
| `render(props)` | React 组件，接收 `code`、`lang`、`defaults` |
| `defaults` | 可选默认配置，注册时浅冻结 |
| `limits.blockBytes` | 可选围栏 UTF-8 字节上限，仍受全局 64 KiB 约束 |
| `error` | 可选校验失败文案 |

```js
import React from 'react';
import { registerComponent } from '../src/client.js';

const dispose = registerComponent({
  name: 'local-summary',
  version: 1,
  schema: { kind: 'text', validate: code => code.trim().length > 0 },
  defaults: { heading: '摘要' },
  limits: { blockBytes: 4096 },
  error: '摘要正文为空',
  render({ code, defaults }) {
    return React.createElement('section', null,
      React.createElement('strong', null, defaults.heading),
      React.createElement('p', null, code));
  },
});
```

`ComponentRegistry` 可以独立实例化用于测试。运行时的 `registerComponent` 使用插件内的注册表。Markdown 能选择已注册名称并传入数据。注册函数由可信的插件模块调用。新组件须使用白名单取字段，限制递归和数据量，并通过测试覆盖失败输入与销毁行为。
