const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
function createClient(browser = {}) {
  let module, hooks, cursor;
  class Component { constructor(props) { this.props = props; } }
  const mock = {
    Component, createElement: (type, props, ...children) => ({type,props:props ?? {},children}),
    useMemo(factory) { return factory(); },
    useEffect() {},
    useState(initial) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = typeof initial === 'function' ? initial() : initial;
      return [hooks[index], next => { hooks[index] = typeof next === 'function' ? next(hooks[index]) : next; }];
    },
  };
  const context = {URL, TextEncoder, window:{__ModuleLoader__:{load:value=>{module=value}}}, ...browser};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../client.js'),'utf8'),context);
  const client = module.factory(name => {
    if (name === 'react') return mock;
    throw Error('Unexpected client dependency: '+name);
  });
  return {client, mount(Component, props) {
    hooks = [];
    return () => { cursor = 0; return Component(props); };
  }, fence(lang,input) {
    const layer = client.FenceLayer({lang,code:typeof input === 'string'?input:JSON.stringify(input)});
    return layer.children?.[0]?.type instanceof Function || typeof layer.children?.[0]?.type === 'function'
      ? this.mount(layer.children[0].type,layer.children[0].props) : () => layer;
  }};
}
function walk(node) {
  if (Array.isArray(node)) return node.flatMap(walk);
  return node && typeof node === 'object' ? [node,...walk(node.children)] : [];
}
function text(node) {
  if (Array.isArray(node)) return node.map(text).join(' ');
  return node && typeof node === 'object' ? text(node.children) : String(node ?? '');
}
module.exports = {createClient,walk,text};
