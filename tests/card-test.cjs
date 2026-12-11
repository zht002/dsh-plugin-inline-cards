const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');

let hooks = [];
let hookIndex = 0;
class FakeComponent { constructor(props) { this.props = props || {}; } }
const React = {
  Component: FakeComponent,
  createElement: function (type, props) {
    const p = Object.assign({}, props || {});
    const kids = Array.prototype.slice.call(arguments, 2);
    if (kids.length) p.children = kids.length === 1 ? kids[0] : kids;
    return { type, props: p };
  },
  useState: function (init) {
    const i = hookIndex++;
    if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init;
    return [hooks[i], function (v) { hooks[i] = typeof v === 'function' ? v(hooks[i]) : v; }];
  },
};

let mod = null;
global.localStorage = undefined; // Node 24 自带 localStorage，测试里显式关掉
global.window = { __ModuleLoader__: { load: (m) => { mod = m; } } };
const src = fs.readFileSync(CLIENT, 'utf8');
new Function('window', src)(global.window);
if (!mod) throw new Error('module not registered');
const m = mod.factory((n) => { if (n === 'react') return React; throw new Error('unexpected require: ' + n); });
if (typeof m.apply !== 'function') throw new Error('missing apply');

function walk(node, visit) {
  if (node == null || typeof node === 'boolean') return;
  if (typeof node === 'string' || typeof node === 'number') return visit({ text: String(node) });
  if (Array.isArray(node)) return node.forEach((n) => walk(n, visit));
  visit(node);
  if (node.props) walk(node.props.children, visit);
}
function texts(node) { const out = []; walk(node, (n) => { if (n.text !== undefined) out.push(n.text); }); return out.join(' | '); }
function findAll(node, pred) { const out = []; walk(node, (n) => { if (n.type && pred(n)) out.push(n); }); return out; }
function buttonByText(tree, label) { return findAll(tree, (n) => n.type === 'button' && typeof (n.props && n.props.children) === 'string' && n.props.children.indexOf(label) >= 0)[0]; }
function render(props) { hookIndex = 0; return m.InlineCard(props); }

let pass = 0, fail = 0;
function ok(name, cond, extra) { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); } }

console.log('A invalid JSON');
let t = render({ lang: 'card', code: '{ nope' });
ok('shows error box', texts(t).indexOf('不是合法 JSON') >= 0);

console.log('B full card');
const card = {
  title: '选一个方案',
  subtitle: '只在本页生效',
  steps: [
    { title: '第一步', text: '挑一个', widgets: [
      { type: 'radio', id: 'plan', label: '方案', options: ['甲', '乙', '丙'] },
      { type: 'slider', id: 'n', label: '数量', min: 1, max: 10, step: 1, value: 3 },
      { type: 'text', id: 'note', label: '备注', placeholder: '可留空' },
    ] },
    { title: '第二步', widgets: [ { type: 'multi', id: 'extras', label: '附加', options: ['x', 'y'] } ] },
  ],
};
hooks = [];
t = render({ lang: 'card', code: JSON.stringify(card) });
ok('title rendered', texts(t).indexOf('选一个方案') >= 0);
ok('step badge', texts(t).indexOf('第 1 / 2 步') >= 0);
ok('3 chips', findAll(t, (n) => n.type === 'button' && ['甲','乙','丙'].indexOf(n.props.children) >= 0).length === 3);
ok('slider', findAll(t, (n) => n.type === 'input' && n.props.type === 'range').length === 1);
ok('text input', findAll(t, (n) => n.type === 'input' && n.props.type === 'text').length === 1);
buttonByText(t, '乙').props.onClick();
t = render({ lang: 'card', code: JSON.stringify(card) });
ok('chip selected', findAll(t, (n) => n.type === 'button' && n.props.children === '乙' && /76,141,255/.test(n.props.style.border)).length === 1);
findAll(t, (n) => n.type === 'input' && n.props.type === 'range')[0].props.onChange({ target: { value: '7' } });
t = render({ lang: 'card', code: JSON.stringify(card) });
findAll(t, (n) => n.type === 'input' && n.props.type === 'text')[0].props.onChange({ target: { value: '要快点' } });
t = render({ lang: 'card', code: JSON.stringify(card) });
ok('text kept', findAll(t, (n) => n.type === 'input' && n.props.value === '要快点').length === 1);
buttonByText(t, '下一步').props.onClick();
t = render({ lang: 'card', code: JSON.stringify(card) });
ok('step 2', texts(t).indexOf('第 2 / 2 步') >= 0);
buttonByText(t, 'x').props.onClick();
t = render({ lang: 'card', code: JSON.stringify(card) });
buttonByText(t, 'y').props.onClick();
t = render({ lang: 'card', code: JSON.stringify(card) });
buttonByText(t, '完成').props.onClick();
t = render({ lang: 'card', code: JSON.stringify(card) });
const sum = texts(t);
ok('summary plan readable', sum.indexOf('方案：') >= 0 && sum.indexOf('乙') >= 0, sum.slice(-140));
ok('summary slider readable', sum.indexOf('数量：') >= 0 && sum.indexOf('7') >= 0);
ok('summary text kept', sum.indexOf('要快点') >= 0);
ok('summary extras joined', sum.indexOf('x / y') >= 0, sum.slice(-80));

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);