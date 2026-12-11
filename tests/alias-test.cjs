const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');
global.localStorage = undefined;
let mod = null;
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
const R = (C, p) => { hooks = []; hookIndex = 0; return C(p); };
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' :: ' + x : '')); } };
function walk(node, out = []) { if (node == null || typeof node !== 'object') return out; if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; } out.push(node); if (node.props) walk(node.props.children, out); return out; }
const txt = (t) => walk(t).filter((n) => n.props && typeof n.props.children === 'string').map((n) => n.props.children).join(' | ');

console.log('A 短键 card');
const short = JSON.stringify({ title: 'S', widgets: [{ t: 'slider', i: 'n', l: '数量', m: 20, v: 3 }, { t: 'metric', l: '估算', v: { op: 'mul', args: [{ ref: 'n' }, 20] } }] });
let t = R(m.InlineCard, { code: short });
ok('短键 slider 渲染', walk(t).some((n) => n.type === 'input' && n.props.type === 'range'));
ok('短键 label 生效', txt(t).indexOf('数量') >= 0, txt(t).slice(0, 60));
ok('短键 metric 求值', txt(t).indexOf('60') >= 0, txt(t).slice(0, 60));

console.log('B 长键优先生效');
const mixed = JSON.stringify({ widgets: [{ t: 'slider', id: 'n', label: '正式标签', m: 10, v: 1 }] });
t = R(m.InlineCard, { code: mixed });
ok('长键覆盖短键', txt(t).indexOf('正式标签') >= 0, txt(t).slice(0, 60));

console.log('C data 短键');
const d = R(m.DataTable, { code: JSON.stringify({ c: ['a', 'b'], r: [[1, 2]] }) });
ok('短键表格渲染', walk(d).some((n) => n.type === 'table'));
ok('表头正确', walk(d).filter((n) => n.type === 'th').length === 2);

console.log('D chart 短键系列');
const c = R(m.Chart, { code: JSON.stringify({ type: 'bar', labels: ['x'], series: [{ n: 'S', v: [3] }] }) });
ok('chart 短键 name/values', walk(c).some((n) => n.type === 'svg'));

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);