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
const media = ui.fence('image',{src:'https://files.example.test/test.png',alt:'例图'});
const before = media();
check(!walk(before).some(item=>item.type==='img'));
walk(before).find(item=>item.type==='button').props.onClick();
check(walk(media()).find(item=>item.type==='img').props.src==='https://files.example.test/test.png');
check(text(ui.fence('image',{src:'javascript:alert(1)'})()).includes('媒体地址无效'));
const genericMedia=ui.fence('media',{src:'https://files.example.test/sample.WEBP?token=query'});
button(genericMedia(),'加载媒体 · files.example.test').props.onClick();
let picture=walk(genericMedia()).find(item=>item.type==='img');
check(picture.props.hidden && text(genericMedia()).includes('正在加载图片'));
picture.props.onError();
check(!walk(genericMedia()).some(item=>item.type==='img') && text(genericMedia()).includes('图片加载失败'));
button(genericMedia(),'重试加载').props.onClick();
picture=walk(genericMedia()).find(item=>item.type==='img');
picture.props.onLoad();
check(walk(genericMedia()).find(item=>item.type==='img').props.hidden===false);
button(genericMedia(),'关闭媒体').props.onClick();
check(!walk(genericMedia()).some(item=>item.type==='img') && button(genericMedia(),'加载媒体 · files.example.test'));
const mime=ui.fence('media',{src:'https://files.example.test/resource',type:'audio/mpeg'});
button(mime(),'加载媒体 · files.example.test').props.onClick();
const audio=walk(mime()).find(item=>item.type==='audio');
check(audio.props.hidden && audio.props.preload==='metadata' && !audio.props.autoPlay);
audio.props.onLoadedMetadata();
check(walk(mime()).find(item=>item.type==='audio').props.hidden===false);
check(text(ui.fence('media',{src:'https://example.com/file',type:'html'})()).includes('请将 type 设为'));
for (const [kind,extension,element,pattern] of [
  ['media','png','img',/^data:image\/png/],
  ['video','webm','video',/^data:video\/webm/],
  ['audio','mp3','audio',/^data:audio\/mpeg/],
]) {
  const demo=ui.fence(kind,{src:'https://example.com/demo.'+extension});
  check(!walk(demo()).some(item=>item.type===element));
  button(demo(),'加载内置示例').props.onClick();
  check(pattern.test(walk(demo()).find(item=>item.type===element).props.src));
}
check(text(ui.fence('image',{src:'data:image/png;base64,AAAA'})()).includes('媒体地址无效'));
console.log('RESULT pass='+count+' fail=0');
