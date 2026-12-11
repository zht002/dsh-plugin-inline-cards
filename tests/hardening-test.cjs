const assert=require('node:assert/strict');
const {createClient,walk,text}=require('./support/client.cjs');
const {performance}=require('node:perf_hooks');
let count=0;
const check=(value,message)=>{assert(value,message); count++;};

(async()=>{
  const runtime=createClient();
  const {client}=runtime;
  const unknown={type:'pre'};
  const custom={
    name:'example',version:1,schema:{kind:'text',validate:code=>code==='yes'},
    limits:{blockBytes:3},defaults:{caption:'Default'},render(){},error:'Custom error',
  };
  const remove=client.registerComponent(custom);
  check(client.FenceLayer({lang:'example',code:'yes'}).children[0].props.defaults.caption==='Default','defaults reach registered component');
  check(text(client.FenceLayer({lang:'example',code:'no'})).includes('Custom error'),'schema rejects input with component message');
  check(text(client.FenceLayer({lang:'example',code:'哈哈'})).includes('超限'),'UTF-8 per-component limit');
  assert.throws(()=>client.registerComponent(custom),/重复/); count++;
  remove();
  check(client.FenceLayer({lang:'example',code:'yes',children:unknown})===unknown,'unregistered component falls through');
  const off=client.registerComponent({...custom,schema:{validate(){throw Error('broken');}}});
  check(text(client.FenceLayer({lang:'example',code:'yes'})).includes('Custom error'),'thrown validator isolated');
  off();
  check(client.FenceLayer({lang:'chart',streaming:true,code:'{',children:unknown})===unknown,'streaming uses native fallback');
  const oversize='x'.repeat(1024*1024);
  const start=performance.now();
  const rejected=Array.from({length:100},()=>text(client.FenceLayer({lang:'chart',code:oversize})).includes('超限'));
  check(rejected.every(Boolean),'repeated oversized inputs are rejected');
  check(performance.now()-start<1500,'oversized rejection stays bounded');
  check(text(runtime.fence('data',{columns:Array.from({length:41},(_,i)=>String(i)),rows:[[1]]})()).includes('单元格超限'),'column cap');
  check(text(runtime.fence('data',{columns:Array.from({length:40},(_,i)=>String(i)),rows:Array(201).fill([1])})()).includes('单元格超限'),'total cells cap');
  const filter=runtime.fence('data',{columns:['Name'],rows:[['one'],['two']],filter:true})();
  const rendered=runtime.mount(filter.type,filter.props);
  const input=walk(rendered()).find(node=>node.type==='input');
  input.props.onChange({currentTarget:{value:'two'}});
  check(!text(rendered()).includes('one')&&text(rendered()).includes('two'),'data filter only shows matching rows');

  const find=(tree,type,label)=>walk(tree).find(node=>node.type===type && (label===undefined || text(node)===label));
  const card=runtime.fence('form',{steps:[{widgets:[{type:'text',label:'First'}]},{widgets:[{type:'text',label:'Second'}]}]});
  find(card(),'input').props.onChange({target:{value:'value kept in step one'}});
  find(card(),'button','下一步').props.onClick();
  check(find(card(),'input').props.value==='','anonymous fields are isolated across steps');
  find(card(),'button','上一步').props.onClick();
  check(find(card(),'input').props.value==='value kept in step one','go back retains first step');
  const chosen=runtime.fence('form',{widgets:[{type:'select',id:'select',label:'Select',options:[true,false],required:true}]});
  find(chosen(),'select').props.onChange({target:{value:'1'}});
  find(chosen(),'button','完成').props.onClick();
  check(text(chosen()).includes('收起结果'),'explicit false is a valid required option');
  check(text(runtime.fence('form',{widgets:[{type:'date',value:'2026-02-30'}]})()).includes('日期格式无效'),'date must exist');

  const {storageKey,loadCard,saveCard}=await import('../src/core/storage.js');
  const records=new Map();
  global.localStorage={get length(){return records.size},key:i=>[...records.keys()][i],getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
  const id={sessionId:'s',messageId:'m',fenceId:'f'};
  const fields={allowed:new Set(['known','secret']),sensitive:new Set(['secret'])};
  const key=storageKey(id);
  saveCard(id,'fixture',{known:'good'},1,false,fields);
  const saved=JSON.parse(records.get(key));
  records.set(key,JSON.stringify({...saved,v:2,values:{known:'valid',secret:'hidden',extra:'ignored'}}));
  check(loadCard(id,'fixture',fields).values.known==='valid','stable v2 state migrates');
  check(JSON.parse(records.get(key)).v===3&&!records.get(key).includes('hidden'),'stable v2 migration applies sensitive filter');
  records.set('dsh-inline-cards:v1:hash','{"v":1,"values":{"known":"legacy"}}');
  check(loadCard(undefined,'fixture',fields)===null,'old content-only state cannot cross message boundaries');
  check(loadCard(id,'modified fixture',fields)===null,'edited fence invalidates prior state');
  for(let i=0;i<70;i++) saveCard({...id,messageId:'m'+i},'fixture',{known:'value'},0,false,fields);
  check([...records.keys()].filter(key=>key.startsWith('dsh-inline-cards:v2:')).length===64,'scoped storage record quota');
  check(records.has('dsh-inline-cards:v1:hash'),'legacy unowned storage not modified');
  console.log('RESULT pass='+count+' fail=0');
})().catch(error=>{console.error(error);process.exitCode=1;});
