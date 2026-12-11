const path = require('path');
const CLIENT = path.join(__dirname, '..', 'client.js');
const fs = require('fs');
let mod = null;
global.localStorage = undefined; // Node 24 自带 localStorage，测试里显式关掉
global.window = { __ModuleLoader__: { load: (m) => { mod = m; } } };
new Function('window', fs.readFileSync(CLIENT, 'utf8'))(global.window);
class FC { constructor(p) { this.props = p || {}; } }
const React = { Component: FC, createElement: () => null, useState: (v) => [v, () => {}] };
const m = mod.factory((n) => { if (n === 'react') return React; throw new Error(n); });

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' :: ' + x : '')); } };

// 无 document 时是安全 no-op
ok('no-document no-op', typeof m.installCodeFont() === 'function');

// 有 document：注入一条 style
const created = [];
global.document = {
  getElementById: () => null,
  createElement: (tag) => { const el = { tag, id: '', textContent: '', removed: false, remove() { this.removed = true; } }; created.push(el); return el; },
  head: { appendChild: (el) => { el.appended = true; } },
};
const off = m.installCodeFont();
ok('style element created', created.length === 1 && created[0].tag === 'style');
ok('style has id', created[0].id === 'dsh-inline-cards-code-font');
ok('targets markdown pre', created[0].textContent.indexOf('[class*="_markdown_"] pre') >= 0, created[0].textContent.slice(0, 80));
ok('bumps to 1em', created[0].textContent.indexOf('font-size:1em !important') >= 0);
ok('appended to head', created[0].appended === true);
off();
ok('dispose removes element', created[0].removed === true);

// 已存在 id 时不重复注入
global.document.getElementById = () => ({});
const before = created.length;
m.installCodeFont();
ok('idempotent', created.length === before);

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);