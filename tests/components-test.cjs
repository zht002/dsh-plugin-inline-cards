const assert = require('node:assert/strict');
const {createClient,walk,text} = require('./support/client.cjs');
const ui = createClient();
let count = 0;
function check(condition) { assert.ok(condition); count++; }
for (const name of ['grid','row','column','accordion','carousel','card-group','divider','spacer']) {
  const tree = ui.fence(name,{children:['第一项','第二项'],theme:'dark'})();
  check(tree.type === 'div' && tree.props['data-layout-theme'] === 'dark' && tree.props['data-layout-kind'] === name);
}
check(text(ui.fence('grid',{children:[{type:'script'}]})()).includes('未知布局类型'));
const titledLayout = ui.fence('accordion',{children:[{title:'标题',text:'内容'}]})();
check(walk(titledLayout).some(item=>item.type==='summary' && text(item)==='标题'));
check(text(titledLayout).match(/标题/g)?.length===1);
check(text(ui.fence('carousel',{title:'操作步骤',text:'逐项查看',children:['第一页']})()).includes('操作步骤 逐项查看'));
const make = ui.fence('form',{widgets:[{type:'number',id:'n',label:'数量',required:true,min:1,max:9},
  {type:'switch',id:'on',label:'开关'}, {type:'select',id:'path',label:'路径',options:['甲','乙']}]});
let card = make();
const button = (tree,name) => walk(tree).find(item=>item.type==='button' && text(item)===name);
button(card,'完成').props.onClick();
card = make();
check(text(card).includes('请填写 数量'));
const number = walk(card).find(item=>item.props?.type==='number');
number.props.onChange({target:{value:'3',valueAsNumber:3}});
card = make();
button(card,'完成').props.onClick();
card = make();
check(text(card).includes('数量： 3'));
check(walk(card).some(item=>item.props?.role==='switch'));
check(walk(card).some(item=>item.type==='select'));
for (const name of ['metric','metrics','progress','status','key-value']) {
  check(text(ui.fence(name,{items:[{label:'负载',value:25}]})()).includes('25'));
}
const media = ui.fence('image',{src:'https://example.com/test.png',alt:'例图'});
const before = media();
check(!walk(before).some(item=>item.type==='img'));
walk(before).find(item=>item.type==='button').props.onClick();
check(walk(media()).find(item=>item.type==='img').props.src==='https://example.com/test.png');
check(text(ui.fence('image',{src:'javascript:alert(1)'})()).includes('媒体地址无效'));
console.log('RESULT pass='+count+' fail=0');
