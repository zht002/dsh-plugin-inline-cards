const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');
let mod = null;
global.localStorage = undefined; // Node 24 自带 localStorage，测试里显式关掉
global.window = { __ModuleLoader__: { load: (m) => { mod = m; } } };
new Function('window', fs.readFileSync(CLIENT, 'utf8'))(global.window);
class FakeComponent { constructor(props) { this.props = props || {}; } }
const React = {
  Component: FakeComponent, createElement: (type, props) => ({ type, props: props || {} }), useState: (v) => [v, () => {}] };
const m = mod.factory((n) => { if (n === 'react') return React; throw new Error('unexpected require ' + n); });

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' :: ' + x : '')); } };

ok('exports.inject is [slots]', Array.isArray(m.inject) && m.inject[0] === 'slots');
const regs = [];
m.apply({ effect: (fn) => { fn(); return () => {}; }, slots: { inject: (n2, fn) => fn(), register: (opts, Comp) => { regs.push({ opts, Comp }); return () => {}; } } });
ok('exactly one entry', regs.length === 1, String(regs.length));
const e = regs[0];
ok('slot name', e.opts.name === 'conversation.chat.markdown.fence');
ok('unkeyed layer', e.opts.key === undefined, String(e.opts.key));
ok('outermost order -100', e.opts.order === -100, String(e.opts.order));
ok('component is function', typeof e.Comp === 'function');

const fallback = { type: 'pre' };
ok('non-card delegates children', e.Comp({ lang: 'python', code: 'x=1', children: fallback }) === fallback);
ok('流式围栏保留宿主原文', e.Comp({ lang:'chart', code:'{', streaming:true, children:fallback }) === fallback);
const card = JSON.stringify({ title: 'T', steps: [{ title: 's', widgets: [{ type: 'radio', id: 'a', options: ['1'] }] }] });
const out = e.Comp({ lang: 'card', code: card });
ok('card dispatches to component', typeof out.type === 'function', typeof (out && out.type));
const out2 = e.Comp({ owner: { lang: 'card', code: card }, children: null });
ok('owner-prop shape also works', typeof out2.type === 'function');

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);