const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');
let mod = null;
global.localStorage = undefined; // Node 24 自带 localStorage，测试里显式关掉
global.window = { __ModuleLoader__: { load: (m) => { mod = m; } } };
new Function('window', fs.readFileSync(CLIENT, 'utf8'))(global.window);
let hooks = [], hookIndex = 0;
class FC { constructor(p) { this.props = p || {}; } }
const React = {
  Component: FC,
  createElement: function (t, p) { const props = Object.assign({}, p || {}); const k = Array.prototype.slice.call(arguments, 2); if (k.length) props.children = k.length === 1 ? k[0] : k; return { type: t, props }; },
  useState: function (v) { const i = hookIndex++; if (!(i in hooks)) hooks[i] = v; return [hooks[i], (nv) => { hooks[i] = typeof nv === 'function' ? nv(hooks[i]) : nv; }]; },
};
const m = mod.factory((n) => { if (n === 'react') return React; throw new Error(n); });
const R = (C, p) => { hookIndex = 0; return C(p); };
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' :: ' + x : '')); } };
function walk(node, out = []) {
  if (node == null || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; }
  out.push(node);
  if (node.props) walk(node.props.children, out);
  return out;
}
const texts = (t) => walk(t).filter((n) => n.props && typeof n.props.children === 'string').map((n) => n.props.children).join(' | ');

console.log('A tabs 圆点');
const code = ['== 改了什么', '- 外框 inherit', '- 标题 1.02em', '  无前缀的一行'].join('\n');
const tabs = R(m.TabsView, { code });
const dots = walk(tabs).filter((n) => n.props && n.props.children === '•');
ok('两条项目各一个圆点', dots.length === 2, String(dots.length));
ok('圆点项文字保留', texts(tabs).indexOf('外框 inherit') >= 0);
ok('无前缀行不加圆点', texts(tabs).indexOf('无前缀的一行') >= 0);
const plain = walk(tabs).filter((n) => n.type === 'div' && typeof n.props.children === 'string' && n.props.children.includes('无前缀的一行'));
ok('无前缀行是普通 div', plain.length === 1);
const blank = R(m.TabsView, { code: ['== A', '- 一', '', '- 二'].join('\n') });
ok('空行产生间距占位', walk(blank).some((n) => n.props && n.props.style && n.props.style.height === '0.45em'));

console.log('B 嵌套缩进');
const nested = R(m.TabsView, { code: ['== X', '- 一级', '  - 二级'].join('\n') });
const items = walk(nested).filter((n) => n.props && n.props.style && n.props.style.paddingLeft);
ok('二级有左内边距', items.some((n) => n.props.style.paddingLeft === '1.1em'), JSON.stringify(items.map((n) => n.props.style.paddingLeft)));

console.log('C callout 圆点');
const co = R(m.Callout, { code: 'warn: 标题\n- 第一点\n- 第二点' });
ok('callout 两个圆点', walk(co).filter((n) => n.props && n.props.children === '•').length === 2);
ok('callout 标题仍在', texts(co).indexOf('标题') >= 0);

console.log('D 原有行为');
const flat = R(m.TabsView, { code: ['== A', '纯文本一', '纯文本二'].join('\n') });
ok('纯文本不加点', walk(flat).filter((n) => n.props && n.props.children === '•').length === 0);
ok('纯文本保留', texts(flat).indexOf('纯文本二') >= 0);

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);