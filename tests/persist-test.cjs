const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');
let mod = null;
global.window = { __ModuleLoader__: { load: (m) => { mod = m; } } };
new Function('window', fs.readFileSync(CLIENT, 'utf8'))(global.window);

// fake localStorage
const mem = new Map();
global.localStorage = {
  get length() { return mem.size; }, key: i => [...mem.keys()][i] ?? null,
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

let hooks = [], hookIndex = 0;
class FC { constructor(p) { this.props = p || {}; } }
const React = {
  Component: FC,
  createElement: function (t, p) { const props = Object.assign({}, p || {}); const k = Array.prototype.slice.call(arguments, 2); if (k.length) props.children = k.length === 1 ? k[0] : k; return { type: t, props }; },
  useState: function (init) { const i = hookIndex++; if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init; return [hooks[i], (nv) => { hooks[i] = typeof nv === 'function' ? nv(hooks[i]) : nv; }]; },
};
const m = mod.factory((n) => { if (n === 'react') return React; throw new Error(n); });
const fresh = (C, p) => { hooks = []; hookIndex = 0; return C(p); };
const again = (C, p) => { hookIndex = 0; return C(p); };

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' :: ' + x : '')); } };
function walk(node, out = []) {
  if (node == null || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; }
  out.push(node);
  if (node.props) walk(node.props.children, out);
  return out;
}
const btn = (tree, label) => walk(tree).filter((n) => n.type === 'button' && n.props.children === label)[0];
const txt = (tree) => walk(tree).filter((n) => n.props && typeof n.props.children === 'string').map((n) => n.props.children).join(' | ');

const card = {
  title: 'S', widgets: [
    { type: 'radio', id: 'plan', label: '方案', options: ['甲', '乙'] },
    { type: 'text', id: 'note', label: '备注' },
    { type: 'text', id: 'pwd', label: '密码', inputType: 'password' },
    { type: 'text', id: 'sec', label: '敏感', sensitive: true },
  ],
};
const code = JSON.stringify(card);
const identity = {sessionId:'s',messageId:'m',fenceId:'f'};

console.log('A 写入');
let t = fresh(m.InlineCard, { code, identity });
ok('初始无存储', mem.size === 0);
btn(t, '甲').props.onClick();
t = again(m.InlineCard, { code, identity });
ok('点击后写入存储', mem.size === 1, String(mem.size));
const saved = JSON.parse([...mem.values()][0]);
ok('保存 values', saved.values.plan === '甲', JSON.stringify(saved.values));
ok('保存结构 v/step/done', saved.v === 2 && saved.step === 0 && saved.done === false);

console.log('B 敏感字段');
let ins = walk(t).filter((n) => n.type === 'input');
ins[1].props.onChange({ target: { value: 'p@ss' } });
t = again(m.InlineCard, { code, identity });
ins = walk(t).filter((n) => n.type === 'input');
ins[2].props.onChange({ target: { value: 'secret!' } });
t = again(m.InlineCard, { code, identity });
const saved2 = JSON.parse([...mem.values()][0]);
ok('密码字段不入存储', !JSON.stringify(saved2.values).includes('p@ss'), JSON.stringify(saved2.values));
ok('sensitive:true 不入存储', !JSON.stringify(saved2.values).includes('secret!'));
ok('普通字段仍入存储', JSON.stringify(saved2.values).includes('plan'));

ok('密码为原生密码输入', walk(t).some(n => n.type === 'input' && n.props.type === 'password'));
btn(t,'完成').props.onClick();
t = again(m.InlineCard, { code, identity });
ok('汇总过滤敏感值', !txt(t).includes('p@ss') && !txt(t).includes('secret!'));
console.log('C 恢复');
hooks = []; hookIndex = 0;
const restored = m.InlineCard({ code, identity });
ok('刷新后恢复选项', walk(restored).some((n) => n.type === 'button' && n.props.children === '甲' && n.props.style.borderRadius === '999px' && /76,141,255/.test(n.props.style.border)));

console.log('D 文档指纹');
const other = code;
const t2 = fresh(m.InlineCard, { code: other, identity:{...identity,messageId:'other'} });
ok('相同文档不同消息不串状态', !walk(t2).some((n) => n.type === 'button' && n.props.style.borderRadius === '999px' && /76,141,255/.test(n.props.style.border)));

console.log('E 重置');
const t3 = fresh(m.InlineCard, { code, identity });
btn(t3, '重置').props.onClick();
ok('重置清空存储', mem.size === 0, String(mem.size));
const t4 = fresh(m.InlineCard, { code, identity });
ok('重置后无选中', !walk(t4).some((n) => n.type === 'button' && n.props.style.borderRadius === '999px' && /76,141,255/.test(n.props.style.border)));

console.log('F 损坏数据');
mem.set('dsh-inline-cards:v1:' + 'x', '{{{');
const t5 = fresh(m.InlineCard, { code, identity });
ok('损坏数据不崩', !!t5);

console.log('G 无 localStorage 环境');
delete global.localStorage;
const t6 = fresh(m.InlineCard, { code, identity });
ok('无存储环境可用', !!t6 && walk(t6).length > 0);
global.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);