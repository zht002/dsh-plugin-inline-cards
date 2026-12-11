import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { getEncoding } from 'js-tiktoken';
import { REPLY_FORMAT } from '../index.js';
import { parseJsonObject } from '../src/core/parser.js';

const root=import.meta.dirname+'/..';
const require=createRequire(import.meta.url);
const {createClient,walk}=require('../tests/support/client.cjs');
const encode=getEncoding('cl100k_base');
const tokens=value=>encode.encode(value).length;
const fence=(name,text)=>['\x60\x60\x60'+name,typeof text==='string'?text:JSON.stringify(text),'\x60\x60\x60'].join('\n');
const fields=label=>({type:'slider',id:'n',label,min:1,max:20,step:1,value:3});
const short=label=>({t:'slider',i:'n',l:label,n:1,m:20,s:1,v:3});
const chart={labels:['一','二','三'],series:[{name:'请求',values:[3,6,5]}]};
const graph=label=>({nodes:[{id:'A',label},{id:'B',label:'存储'}],edges:[['A','B','写入']]});
const display=label=>({label,value:96,unit:'%'});
const examples={
  card:{value:label=>({title:label,widgets:[fields(label)]}),short:label=>({title:label,widgets:[short(label)]})},
  form:{value:label=>({widgets:[fields(label)]}),short:label=>({widgets:[short(label)]})},
  data:{value:label=>({columns:['名称','请求'],rows:[[label,3],['二',6],['三',5]]}),short:label=>({c:['名称','请求'],r:[[label,3],['二',6],['三',5]]}),plain:label=>'|名称|请求|\n|-|-:|\n|'+label+'|3|\n|二|6|\n|三|5|'},
  chart:{value:label=>({...chart,title:label}),short:label=>({title:label,labels:chart.labels,series:[{n:'请求',v:[3,6,5]}]})},
  flow:{value:label=>'A: '+label+'\nB: 存储\nA -> B : 写入',plain:label=>label+' → 存储（写入）'},
  mermaid:{value:label=>'flowchart TD\nA['+label+'] -->|写入| B[存储]',plain:label=>label+' → 存储（写入）'},
  tree:{value:label=>label+'/\n  logs/\n  main.js',plain:label=>'- '+label+'/\n  - logs/\n  - main.js'},
  tabs:{value:label=>'== '+label+'\n数据\n== 历史\n缓存',plain:label=>'**'+label+'**：数据\n**历史**：缓存'},
  timeline:{value:label=>'09:00 | '+label+' | ok',plain:label=>'09:00 '+label+'，完成。'},
  callout:{value:label=>'note: '+label+'\n数据已生成',plain:label=>'> **'+label+'**：数据已生成'},
  divider:{value:()=>({}),plain:()=>'---'},
  spacer:{value:()=>({size:12}),plain:()=>'\n'},
  gauge:{value:label=>({title:label,value:67}),plain:label=>label+'：67 / 100'},
  scatter:{value:label=>({title:label,series:[{values:[[1,4],[2,5],[3,6]]}]}),plain:label=>label+'：(1, 4)、(2, 5)、(3, 6)'},
  metrics:{value:label=>({items:[display(label),{label:'重试',value:4}]}),plain:label=>label+'：96%，重试：4'},
  status:{value:label=>({label,status:'ok',value:'完成'}),plain:label=>label+'：完成'},
  'key-value':{value:label=>({values:{模块:label,请求:3}}),plain:label=>'- 模块：'+label+'\n- 请求：3'},
  media:{value:label=>({type:'image',src:'https://example.com/item.png',alt:label}),plain:label=>'!['+label+'](https://example.com/item.png)'},
  code:{value:label=>'// '+label+'\nconst n = 3;',plain:label=>fence('js','// '+label+'\nconst n = 3;')},
  terminal:{value:label=>label+'> status\nReady',plain:label=>fence('text',label+'> status\nReady')},
  log:{value:label=>'INFO '+label+'\nWARN retry',plain:label=>fence('text','INFO '+label+'\nWARN retry')},
  hex:{value:()=> '00 10 41 FF',plain:()=> '00 10 41 FF'},
};
for (const name of ['grid','row','column','accordion','carousel','card-group']) examples[name]={value:label=>({children:[{title:label,text:'数据'},{title:'历史',text:'缓存'}]}),plain:examples.tabs.plain};
for (const name of ['bar','line','pie','radar','area','heatmap','donut']) examples[name]={...examples.chart};
for (const name of ['network','architecture','dependency','sequence']) examples[name]={value:graph,plain:examples.flow.plain};
for (const name of ['metric','progress']) examples[name]={value:display,plain:label=>label+'：96%'};
for (const [name,extension] of [['image','png'],['video','mp4'],['audio','mp3']]) examples[name]={
  value:label=>({src:'https://example.com/item.'+extension,alt:label}),
  plain:label=>(name==='image'?'!':'')+'['+label+'](https://example.com/item.'+extension+')',
};
for (const name of ['json','json-viewer']) examples[name]={value:label=>({name:label,value:3}),plain:label=>fence('text',JSON.stringify({name:label,value:3}))};
for (const name of ['yaml','yaml-viewer']) examples[name]={value:label=>'name: '+label+'\nvalue: 3',plain:label=>fence('text','name: '+label+'\nvalue: 3')};
const terms=['开发','报告','环境切换'];
const average=values=>Math.round(values.reduce((sum,x)=>sum+x,0)/values.length*10)/10;
const counts=Object.entries(examples).map(([name,spec])=>{
  const plain=spec.plain ?? (name==='card'||name==='form'?label=>label+'：数量 1–20，当前 3。':label=>label+'：一 3、二 6、三 5。');
  return {name,markdown:average(terms.map(x=>tokens(plain(x)))),long:average(terms.map(x=>tokens(fence(name,spec.value(x))))),
    short:spec.short?average(terms.map(x=>tokens(fence(name,spec.short(x))))):null};
});
let oldPrompt=null;
try {
  const index=execFileSync('git',['show','527e565:index.js'],{cwd:root,encoding:'utf8'});
  const previous=await import('data:text/javascript;base64,'+Buffer.from(index).toString('base64'));
  previous.apply({effect:fn=>fn(),systemPrompt:{section:({text})=>{oldPrompt=tokens(text);}}});
} catch { /* The source distribution does not require the Git history. */ }

function timing(label,count,fn) {
  for (let i=0;i<8;i++) fn(i);
  const samples=[];
  let units;
  for(let i=0;i<count;i++){
    const start=performance.now();
    units=fn(i+10);
    samples.push(performance.now()-start);
  }
  samples.sort((a,b)=>a-b);
  const at=p=>Math.round(samples[Math.ceil(samples.length*p)-1]*1000)/1000;
  return {label,count,medianMs:at(0.5),p95Ms:at(0.95),units};
}
const runtime=createClient();
const values=Array.from({length:2000},(_,i)=>(i%101)-50);
const packed=JSON.stringify({labels:values.map(String),values});
const chartRender=runtime.fence('chart',packed);
const treeRender=createClient().fence('tree',Array.from({length:2000},(_,i)=>'  '.repeat(i%5)+'file-'+i).join('\n'));
const bundle=await readFile(new URL('../client.js',import.meta.url));
const oversize = "x".repeat(1024*1024);
const timings=[
  timing('JSON 2000 points, cold key',100,i=>parseJsonObject(packed.slice(0,-1)+',"sample":'+i+'}').values.length),
  timing('JSON 2000 points, cached',200,()=>parseJsonObject(packed).values.length),
  timing('SVG chart 2000 points, virtual React nodes',80,()=>walk(chartRender()).length),
  timing('Tree 2000 lines, virtual React nodes',80,()=>walk(treeRender()).length),
  timing('Reject 1 MiB fence before UTF-8 allocation',100,()=>runtime.client.FenceLayer({lang:'chart',code:oversize}).type),
];
console.log(JSON.stringify({node:process.version,tokenizer:'cl100k_base',prompt:{baseline:oldPrompt,current:tokens(REPLY_FORMAT)},counts,timings,
  bundle:{bytes:bundle.length,gzip:gzipSync(bundle).length}},null,2));

