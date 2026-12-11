const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
(async () => {
  const { ComponentRegistry } = await (async () => {
    // Use built client exports to preserve the actual host surface.
    let loader;
    vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '../client.js'),'utf8'), {
      window: { __ModuleLoader__: { load(value) { loader = value; } } }
    });
    return loader.factory(() => ({ Component: class {}, createElement: (type, props, ...children) => ({type,props,children}) }));
  })();
  const reg = new ComponentRegistry();
  const item = { name:'sample',version:1,schema:{validate:()=>true},render(){} };
  const off = reg.register(item);
  assert.throws(() => reg.register(item), /重复/);
  assert.equal(reg.get('sample').version, 1);
  off();
  assert.equal(reg.get('sample'), undefined);
  const { safeData, safeUrl } = await import('../src/core/security.js');
  assert.throws(() => safeData(JSON.parse('{"__proto__":{"x":1}}')), /原型/);
  assert.throws(() => safeData(JSON.parse('1e400')), /有限/);
  assert.throws(() => safeData(JSON.parse('['.repeat(26) + '1' + ']'.repeat(26))), /深度/);
  assert.throws(() => safeUrl('javascript:alert(1)'), /HTTPS/);
  assert.throws(() => safeUrl('https://user:password@example.com/'), /HTTPS/);
  assert.equal(safeUrl('https://example.com'), 'https://example.com/');
  const { validateCard } = await import('../src/core/validator.js');
  assert.throws(() => validateCard({steps:[null]}), /步骤/);
  assert.throws(() => validateCard({widgets:[{type:'text',id:'constructor'}]}), /ID/);
  const { evalExpr } = await import('../src/utils/math.js');
  assert.equal(evalExpr({op:'if',args:[true,7,{op:'round',args:[1,200]}]},{}),7);
  assert.equal(evalExpr({ref:'constructor'},{}),undefined);
  const { storageKey,loadCard,saveCard } = await import('../src/core/storage.js');
  const records = new Map();
  global.localStorage = {get length(){return records.size},key:i=>[...records.keys()][i],getItem:id=>records.get(id)??null,setItem:(id,v)=>records.set(id,v),removeItem:id=>records.delete(id)};
  const fields = {allowed:new Set(['input','secret']),sensitive:new Set(['secret'])};
  const id = {sessionId:'s',messageId:'m',fenceId:'f'};
  // 围栏契约没有 identity：必须回退到内容指纹，否则持久化是空转（0.3.0 的 P1）。
  saveCard(undefined,'same',{input:'hello'},0,false,fields);
  assert.equal(records.size,1);
  assert.equal(loadCard(undefined,'same',fields).values.input,'hello');
  assert.equal(loadCard(undefined,'other',fields),null);
  records.clear();
  saveCard(id,'same',{input:'hello',secret:'protected'},0,false,fields);
  assert.equal(loadCard(id,'same',fields).values.input,'hello');
  assert.equal(loadCard({...id,sessionId:'another'},'same',fields),null);
  assert.equal(loadCard({...id,fenceId:'another'},'same',fields),null);
  assert.doesNotMatch(records.get(storageKey(id)), /protected/);
  const old = JSON.parse(records.get(storageKey(id))); old.savedAt = 1;
  records.set(storageKey(id),JSON.stringify(old));
  assert.equal(loadCard(id,'same',fields),null);
  assert.equal(records.size,0);
  console.log('RESULT pass=20 fail=0');
})().catch(error => { console.error(error); process.exitCode = 1; });
