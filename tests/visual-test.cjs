const assert = require('node:assert/strict');
const {createClient,walk,text} = require('./support/client.cjs');
const runtime=createClient();
let count=0;
const check=(value,message)=>{ assert(value,message); count++; };
const draw=(type,spec)=>runtime.fence(type,spec)();
const get=(tree,type)=>walk(tree).filter(node=>node.type===type);
const series=[{name:'A',values:[2,3,1]},{name:'B',values:[1,4,2]}];
const labels=['x','y','z'];
for (const [type,spec,shape] of [
  ['radar',{labels,series},'polygon'],['scatter',{series:[{values:[[-1,4],[2,-5]]}]},'circle'],
  ['area',{labels,series},'polygon'],['gauge',{min:-25,max:25,value:0},'path'],
  ['heatmap',{labels,series},'rect'],['donut',{labels,values:[0,1,2]},'circle'],
]) {
  const tree=draw(type,spec);
  check(get(tree,'svg').length===1 && get(tree,shape).length>0,type+' has geometry');
  check(get(tree,'title').length>0 && text(tree).includes('导出 SVG'),type+' has data tips and export');
}
const bar=draw('chart',{labels:['down','up'],values:[-3,3]});
const zero=get(bar,'line').find(node=>node.props.key==='zero').props.y1;
const signed=get(bar,'rect').filter(node=>node.props.tabIndex===0);
check(signed[0].props.y===zero && signed[1].props.y<zero,'signed bars start on opposite sides of zero');
check(get(draw('pie',{labels,values:[0,1,0]}),'circle').length===1,'one nonzero slice fills the pie');
check(text(draw('chart',{labels,values:[]})).includes('为空'),'empty data gets a hint');
check(text(draw('radar',{labels,values:[5,-3,1]})).includes('输入无效'),'negative radar rejected');
check(text(draw('scatter',{series:[{values:Array(2001).fill([1,2])}]})).includes('超限'),'extra chart cap');
const diagram={nodes:[{id:'a',label:'<foreignObject>',group:'前端',type:'client'},{id:'b',group:'后端',type:'storage'}],edges:[['a','b','读写']]};
for (const kind of ['network','architecture','dependency','sequence']) {
  const tree=draw(kind,diagram);
  check(get(tree,'rect').length>=2 && get(tree,'line').length>=1,kind+' contains nodes and connections');
  check(text(tree).includes('<foreignObject>') && !get(tree,'foreignObject').length,kind+' preserves text safely');
  check(!get(tree,'svg')[0].props.onPointerDown,kind+' is static by default');
}
const interactive=runtime.fence('network',{...diagram,interactive:true});
let tree=interactive();
check(typeof get(tree,'svg')[0].props.onPointerDown==='function','interactive diagram enables pointer drag');
get(tree,'button').find(node=>node.props['aria-label']==='放大').props.onClick();
tree=interactive();
check(walk(tree).some(node=>String(node.props.transform).startsWith('scale(1.25)')),'zoom has a visible state change');
check(text(draw('flow',{nodes:['a'],edges:Array(401).fill(['a','a'])})).includes('连线超限'),'legacy graph edge cap');
check(get(draw('flow',{nodes:['a',{id:'__proto__'}],edges:[null,['a','constructor']]}),'rect').length===1,'implicit nodes reject prototype ids and malformed edges');
check(text(draw('mermaid','flowchart TD\nsubgraph Layer\na[A] --> b[B]\nend')).includes('Layer'),'safe Mermaid subgraph label');
check(text(draw('architecture',{nodes:Array.from({length:65},(_,i)=>String(i))})).includes('规模超限'),'engineering graph safely degrades');
console.log('RESULT pass='+count+' fail=0');
