const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');
let mod = null;
global.localStorage = undefined; // Node 24 自带 localStorage，测试里显式关掉
global.window = { __ModuleLoader__: { load: (m) => { mod = m; } } };
new Function('window', fs.readFileSync(CLIENT, 'utf8'))(global.window);

let hooks = [];
let hookIndex = 0;
class FakeComponent { constructor(props) { this.props = props || {}; } }
const React = {
  Component: FakeComponent,
  createElement: function (t, p) {
    const props = Object.assign({}, p || {});
    const kids = Array.prototype.slice.call(arguments, 2);
    if (kids.length) props.children = kids.length === 1 ? kids[0] : kids;
    return { type: t, props };
  },
  useState: function (init) {
    const i = hookIndex++;
    if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init;
    return [hooks[i], function (v) { hooks[i] = typeof v === 'function' ? v(hooks[i]) : v; }];
  },
};
const m = mod.factory((n) => { if (n === 'react') return React; throw new Error('unexpected ' + n); });
const render = (C, props) => { hookIndex = 0; return C(props); };

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' :: ' + x : '')); } };
function walk(node, out = {}) {
  if (node == null || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; }
  if (node.type) (out[node.type] = out[node.type] || []).push(node);
  if (node.props) walk(node.props.children, out);
  return out;
}
const count = (t, type) => (walk(t)[type] || []).length;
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

console.log('A 错误边界');
const fallback = { type: 'pre' };
const layered = m.FenceLayer({ lang: 'chart', code: '{"labels":["a"],"series":[{"values":[1]}]}' });
ok('FenceLayer wraps with boundary', layered.type === m.FenceBoundary, typeof layered.type);
ok('boundary child is the component', typeof layered.props.children.type === 'function');
ok('unknown lang passes children', m.FenceLayer({ lang: 'python', code: 'x', children: fallback }) === fallback);
const inst = new m.FenceBoundary({ code: 'BOOM-CONTENT' });
inst.state = { failed: true, msg: 'boom message' };
const crashed = inst.render();
ok('degraded box text', texts(crashed).indexOf('渲染失败') >= 0 && texts(crashed).indexOf('boom message') >= 0);
ok('degraded keeps raw content', texts(crashed).indexOf('BOOM-CONTENT') >= 0);
const healthy = new m.FenceBoundary({ code: 'x' });
healthy.state = { failed: false, msg: '' };
healthy.props.children = { type: 'div' };
ok('healthy renders children', healthy.render().type === 'div');
ok('static getDerivedStateFromError', JSON.stringify(m.FenceBoundary.getDerivedStateFromError(new Error('X'))).indexOf('X') > 0);

console.log('B chart 键盘/触摸');
hooks = [];
const spec = JSON.stringify({ labels: ['a', 'b', 'c'], series: [{ name: 'S', values: [3, 7, 5] }] });
let chart = render(m.Chart, { code: spec });
const bars = () => (walk(chart).rect || []).filter((r) => r.props.height > 10);
ok('bars focusable', bars().every((b) => b.props.tabIndex === 0));
ok('bars have aria-label', bars().every((b) => typeof b.props['aria-label'] === 'string' && b.props['aria-label'].length > 2));
ok('bars have focus handler', bars().every((b) => typeof b.props.onFocus === 'function' && typeof b.props.onBlur === 'function'));
ok('bars have click toggle', bars().every((b) => typeof b.props.onClick === 'function'));
bars()[0].props.onFocus();
chart = render(m.Chart, { code: spec });
ok('focus shows tooltip', texts(chart).indexOf('a：3') >= 0, texts(chart).slice(0, 80));
bars()[0].props.onClick();
chart = render(m.Chart, { code: spec });
ok('click toggles tooltip off', texts(chart).indexOf('a：3') < 0);
bars()[0].props.onClick();
chart = render(m.Chart, { code: spec });
ok('click again toggles on', texts(chart).indexOf('a：3') >= 0);
bars()[0].props.onBlur();
chart = render(m.Chart, { code: spec });
ok('blur clears tooltip', texts(chart).indexOf('a：3') < 0);
ok('svg has aria-label', (walk(chart).svg || [])[0].props['aria-label'] === '图表');

console.log('C tree 键盘');
hooks = [];
const treeCode = ['src/', '  index.js', '  util/', '    a.js', 'README.md'].join('\n');
let tree = render(m.TreeView, { code: treeCode });
const items = () => (walk(tree).div || []).filter((d) => d.props && d.props.role === 'treeitem');
ok('rows are treeitems', items().length === 5, String(items().length));
ok('rows focusable', items().every((d) => d.props.tabIndex === 0));
ok('dirs expose aria-expanded', items().filter((d) => d.props['aria-expanded'] !== undefined).length === 2);
ok('container role=tree', (walk(tree).div || []).some((d) => d.props.role === 'tree'));
items()[0].props.onKeyDown({ key: 'Enter', preventDefault() {} });
tree = render(m.TreeView, { code: treeCode });
ok('Enter collapses', texts(tree).indexOf('index.js') < 0);
items()[0].props.onKeyDown({ key: 'ArrowRight', preventDefault() {} });
tree = render(m.TreeView, { code: treeCode });
ok('ArrowRight expands', texts(tree).indexOf('index.js') >= 0);
items()[0].props.onKeyDown({ key: 'ArrowLeft', preventDefault() {} });
tree = render(m.TreeView, { code: treeCode });
ok('ArrowLeft collapses', texts(tree).indexOf('index.js') < 0);

console.log('D tabs 无障碍');
hooks = [];
const tabsCode = ['== 表格', '行列内容', '== 图', '图形内容'].join('\n');
let tabs = render(m.TabsView, { code: tabsCode });
const tabBtns = () => (walk(tabs).button || []);
ok('tablist role', (walk(tabs).div || []).some((d) => d.props.role === 'tablist'));
ok('tabs have role=tab', tabBtns().every((b) => b.props.role === 'tab'));
ok('aria-selected on first', tabBtns()[0].props['aria-selected'] === true && tabBtns()[1].props['aria-selected'] === false);
ok('roving tabindex', tabBtns()[0].props.tabIndex === 0 && tabBtns()[1].props.tabIndex === -1);
ok('panel role', (walk(tabs).div || []).some((d) => d.props.role === 'tabpanel'));
const tablist = (walk(tabs).div || []).filter((d) => d.props.role === 'tablist')[0];
tablist.props.onKeyDown({ key: 'ArrowRight', preventDefault() {} });
tabs = render(m.TabsView, { code: tabsCode });
ok('ArrowRight switches', texts(tabs).indexOf('图形内容') >= 0, texts(tabs).slice(0, 60));
(walk(tabs).div || []).filter((d) => d.props.role === 'tablist')[0].props.onKeyDown({ key: 'ArrowLeft', preventDefault() {} });
tabs = render(m.TabsView, { code: tabsCode });
ok('ArrowLeft switches back', texts(tabs).indexOf('行列内容') >= 0);

console.log('E 原有能力未回归');
hooks = [];
const card = render(m.InlineCard, { code: JSON.stringify({ title: 'T', widgets: [{ type: 'radio', id: 'a', label: '选', options: ['1', '2'] }] }) });
ok('card still renders', texts(card).indexOf('选') >= 0);
const pie = render(m.Chart, { code: JSON.stringify({ type: 'pie', labels: ['x', 'y'], series: [{ values: [2, 5] }] }) });
ok('pie focusable slices', (walk(pie).path || []).every((p) => p.props.tabIndex === 0));
const mm = render(m.MermaidDiagram, { code: ['graph TD', 'A[开始] --> B[结束]'].join('\n') });
ok('mermaid still works', count(mm, 'rect') === 2);
ok('callout still works', texts(render(m.Callout, { code: 'warn: 标题\n正文' })).indexOf('标题') >= 0);
ok('timeline still works', texts(render(m.Timeline, { code: '09:00 | 启动 | ok' })).indexOf('启动') >= 0);
ok('flow still works', count(render(m.FlowDiagram, { code: 'a: A\nb: B\na -> b' }), 'svg') === 1);

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);