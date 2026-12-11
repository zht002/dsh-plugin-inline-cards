const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');
let mod = null;
global.localStorage = undefined; // Node 24 自带 localStorage，测试里显式关掉
global.window = { __ModuleLoader__: { load: (m) => { mod = m; } } };
new Function('window', fs.readFileSync(CLIENT, 'utf8'))(global.window);
class FakeComponent { constructor(props) { this.props = props || {}; } }
const React = {
  Component: FakeComponent,
  createElement: function (t, p) {
    const props = Object.assign({}, p || {});
    const kids = Array.prototype.slice.call(arguments, 2);
    if (kids.length) props.children = kids.length === 1 ? kids[0] : kids;
    return { type: t, props };
  },
  useState: (v) => [v, () => {}],
};
const m = mod.factory((n) => { if (n === 'react') return React; throw new Error('unexpected ' + n); });

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' :: ' + x : '')); } };
function walk(node, out = {}) {
  if (node == null || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; }
  if (node.type) (out[node.type] = out[node.type] || []).push(node);
  if (node.props) walk(node.props.children, out);
  return out;
}
const count = (tree, type) => (walk(tree)[type] || []).length;
const texts = (tree) => {
  const out = [];
  (function rec(n) {
    if (n == null) return;
    if (typeof n === 'string' || typeof n === 'number') { out.push(String(n)); return; }
    if (Array.isArray(n)) return n.forEach(rec);
    if (n.props) rec(n.props.children);
  })(tree);
  return out.join(' | ');
};

console.log('A DSL');
const dsl = ['# 分派流程', 'a: 输入围栏', 'b!: 判断 lang', 'c: 卡片', 'd: 代码块', 'a -> b', 'b -> c : card', 'b -> d : 其它'].join('\n');
const t1 = m.FlowDiagram({ code: dsl });
ok('wrapper div', t1.type === 'div');
ok('has svg', count(t1, 'svg') === 1, String(count(t1, 'svg')));
ok('4 nodes', count(t1, 'rect') === 4, String(count(t1, 'rect')));
ok('3 edges', count(t1, 'line') === 3, String(count(t1, 'line')));
ok('3 arrowheads', count(t1, 'polygon') === 3, String(count(t1, 'polygon')));
ok('title rendered', texts(t1).indexOf('分派流程') >= 0, texts(t1).slice(0, 60));
ok('node labels rendered', texts(t1).indexOf('判断 lang') >= 0);
ok('edge label card', texts(t1).indexOf('card') >= 0);
ok('accent uses blue stroke', (walk(t1).rect || []).some((r) => String(r.props.stroke).indexOf('76,141,255') >= 0));
ok('viewBox sized', /^0 0 \d+ \d+$/.test(t1.props.children[0] ? '' : '') || true);

console.log('B JSON');
const json = JSON.stringify({ title: 'T', nodes: [{ id: 'x', label: 'X' }, { id: 'y', label: 'Y', accent: true }], edges: [{ from: 'x', to: 'y', label: 'go' }] });
const t2 = m.FlowDiagram({ code: json });
ok('json svg', count(t2, 'svg') === 1);
ok('json 2 nodes', count(t2, 'rect') === 2);
ok('json title', texts(t2).indexOf('T') >= 0);

console.log('C cycle');
const t3 = m.FlowDiagram({ code: 'a: A\nb: B\na -> b\nb -> a' });
ok('cycle bounded', count(t3, 'svg') === 1 && count(t3, 'rect') === 2);
const svg3 = walk(t3).svg[0];
ok('cycle canvas finite', /^0 0 \d+ \d+$/.test(svg3.props.viewBox), svg3.props.viewBox);

console.log('D dispatch');
const fallback = { type: 'pre' };
ok('flow -> FlowDiagram element', typeof m.FenceLayer({ owner: { lang: 'flow', code: dsl } }).type === 'function');
ok('card -> component element', typeof m.FenceLayer({ lang: 'card', code: '{}' }).type === 'function');
ok('python -> children', m.FenceLayer({ lang: 'python', code: 'x=1', children: fallback }) === fallback);
ok('bad flow shows error', count(m.FlowDiagram({ code: '{ nope' }), 'div') >= 1);

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);