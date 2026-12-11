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
  useState: function (init) { const i = hookIndex++; if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init; return [hooks[i], (nv) => { hooks[i] = typeof nv === 'function' ? nv(hooks[i]) : nv; }]; },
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

const card = (widgets, state) => R(m.InlineCard, { code: JSON.stringify({ title: 'T', widgets }) });

console.log('A card 新控件');
hooks = [];
let c1 = card([{ type: 'metric', label: '估算', value: { op: 'mul', args: [{ ref: 'n' }, 20] }, unit: '单位', digits: 0 }], {});
hooks[1] = { n: 7 };
c1 = card([{ type: 'metric', label: '估算', value: { op: 'mul', args: [{ ref: 'n' }, 20] }, unit: '单位', digits: 0 }]);
ok('metric 表达式求值', texts(c1).indexOf('140') >= 0, texts(c1).slice(0, 80));
ok('metric 显示单位', texts(c1).indexOf('单位') >= 0);

hooks = [0, { n: 5 }, false];
const c2 = card([{ type: 'progress', label: '完成度', value: { ref: 'n' }, max: 10 }]);
const fills = walk(c2).filter((n) => n.props && n.props.style && typeof n.props.style.width === 'string' && n.props.style.width.endsWith('%'));
ok('progress 计算百分比', fills.length === 1 && fills[0].props.style.width === '50%', fills[0] && fills[0].props.style.width);
ok('progress 显示 x / max', texts(c2).indexOf('5 / 10') >= 0, texts(c2).slice(0, 60));

hooks = [0, { on: true }, false];
const c3 = card([{ type: 'badge', label: '状态', text: { op: 'if', args: [{ ref: 'on' }, '已启用', '已停用'] } }]);
ok('badge 条件文本', texts(c3).indexOf('已启用') >= 0, texts(c3).slice(0, 60));

console.log('B 表达式引擎');
const expr = (v, st) => { const out = card([{ type: 'metric', label: 'x', value: v }]); return texts(out); };
ok('add 多参', expr({ op: 'add', args: [1, 2, 3] }).indexOf('6') >= 0);
ok('sub', expr({ op: 'sub', args: [10, 4] }).indexOf('6') >= 0);
ok('div 正常', expr({ op: 'div', args: [9, 3] }).indexOf('3') >= 0);
ok('div 除零可读', expr({ op: 'div', args: [1, 0] }).indexOf('不能除以零') >= 0, expr({ op: 'div', args: [1, 0] }).slice(0, 60));
ok('min/max', expr({ op: 'max', args: [2, 9, 4] }).indexOf('9') >= 0);
ok('round', texts(card([{ type: 'metric', label: 'x', value: { op: 'round', args: [3.14159, 2] }, digits: 2 }])).indexOf('3.14') >= 0);
ok('abs', expr({ op: 'abs', args: [-5] }).indexOf('5') >= 0);
ok('eq/lt', expr({ op: 'if', args: [{ op: 'lt', args: [1, 2] }, 'yes', 'no'] }).indexOf('yes') >= 0);
ok('and 短路（不触发除零）', expr({ op: 'if', args: [{ op: 'and', args: [false, { op: 'div', args: [1, 0] }] }, 'T', 'F'] }).indexOf('F') >= 0);
ok('not', expr({ op: 'if', args: [{ op: 'not', args: [true] }, 'T', 'F'] }).indexOf('F') >= 0);
ok('未知运算可读', expr({ op: 'nope', args: [] }).indexOf('未知运算') >= 0, expr({ op: 'nope', args: [] }).slice(0, 60));
ok('digits 生效', texts(card([{ type: 'metric', label: 'x', value: 3.14159, digits: 2 }])).indexOf('3.14') >= 0);
ok('0/0 报除零', texts(card([{ type: 'metric', label: 'x', value: { op: 'div', args: [0, 0] } }])).indexOf('不能除以零') >= 0);
ok('布尔显示 true/false', texts(card([{ type: 'metric', label: 'x', value: { op: 'gt', args: [2, 1] } }])).indexOf('true') >= 0);

console.log('C data 表格');
const t1 = R(m.DataTable, { code: JSON.stringify({ title: 'T', columns: ['名称', '值'], rows: [['a', 1], ['b', 2]], align: ['left', 'right'] }) });
ok('渲染 table', walk(t1).some((n) => n.type === 'table'));
ok('两个表头', walk(t1).filter((n) => n.type === 'th').length === 2);
ok('四格数据', walk(t1).filter((n) => n.type === 'td').length === 4);
ok('右对齐生效', walk(t1).filter((n) => n.type === 'td').some((n) => n.props.style.textAlign === 'right'));
ok('非法输入有错误框', texts(R(m.DataTable, { code: '{ nope' })).indexOf('data 需要 JSON') >= 0);
ok('空数据有错误框', texts(R(m.DataTable, { code: '{"columns":[],"rows":[]}' })).indexOf('data 数据为空') >= 0);

console.log('D 分派');
ok('data 已注册', typeof m.FenceLayer({ lang: 'data', code: '{}' }).type === 'function');
ok('未知语言透传', (() => { const f = { type: 'pre' }; return m.FenceLayer({ lang: 'python', code: 'x', children: f }) === f; })());

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);