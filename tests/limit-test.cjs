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
const R = (C, p) => { hooks = []; hookIndex = 0; return C(p); };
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

console.log('A 块体积');
const huge = JSON.stringify({ title: 'T', steps: [{ widgets: [{ type: 'text', id: 'a', label: 'x'.repeat(70000) }] }] });
ok('>64KiB 被拒', texts(R(m.FenceLayer, { lang: 'card', code: huge })).indexOf('围栏内容超限') >= 0, texts(R(m.FenceLayer, { lang: 'card', code: huge })).slice(0, 60));

console.log('B 图表点数');
const pts = Array.from({ length: 2001 }, (_, i) => i);
const chartCode = JSON.stringify({ labels: Array.from({ length: 2001 }, (_, i) => 'L' + i), series: [{ values: pts }] });
ok('2001 点被拒', texts(R(m.Chart, { code: chartCode })).indexOf('数据点超限') >= 0);
ok('2000 点仍可用', walk(R(m.Chart, { code: JSON.stringify({ labels: Array.from({ length: 2000 }, (_, i) => i), series: [{ values: pts.slice(0, 2000) }] }) })).some((n) => n.type === 'svg'));

console.log('C 行数/节点');
const bigTree = Array.from({ length: 2001 }, (_, i) => 'f' + i).join('\n');
ok('tree 2001 行被拒', texts(R(m.TreeView, { code: bigTree })).indexOf('行数超限') >= 0);
const bigTable = JSON.stringify({ columns: ['a'], rows: Array.from({ length: 501 }, (_, i) => [i]) });
ok('data 501 行被拒', texts(R(m.DataTable, { code: bigTable })).indexOf('行数超限') >= 0);
const bigFlow = Array.from({ length: 201 }, (_, i) => 'n' + i + ': N' + i).join('\n');
ok('flow 201 节点被拒', texts(R(m.FlowDiagram, { code: bigFlow })).indexOf('节点超限') >= 0);

console.log('D card 结构');
const manySteps = JSON.stringify({ steps: Array.from({ length: 21 }, () => ({ widgets: [] })) });
ok('card 21 步被拒', texts(R(m.InlineCard, { code: manySteps })).indexOf('步数超限') >= 0);
const manyWidgets = JSON.stringify({ steps: [{ widgets: Array.from({ length: 31 }, (_, i) => ({ type: 'text', id: 'w' + i, label: 'x' })) }] });
ok('card 单步 31 控件被拒', texts(R(m.InlineCard, { code: manyWidgets })).indexOf('控件过多') >= 0);

console.log('E 正常输入不被误伤');
ok('正常 card', walk(R(m.InlineCard, { code: JSON.stringify({ title: 'T', widgets: [{ type: 'radio', id: 'a', label: 'x', options: ['1'] }] }) })).some((n) => n.type === 'div'));
ok('正常 flow', walk(R(m.FlowDiagram, { code: 'a: A\nb: B\na -> b' })).some((n) => n.type === 'svg'));
ok('正常 tree', walk(R(m.TreeView, { code: 'a\n  b' })).length > 0);
ok('正常 data', walk(R(m.DataTable, { code: '{"columns":["a"],"rows":[[1]]}' })).some((n) => n.type === 'table'));

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);