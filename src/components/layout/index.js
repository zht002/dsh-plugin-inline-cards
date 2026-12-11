import React from 'react';
import { parseJsonObject } from '../../core/parser.js';
import { isRecord } from '../../core/security.js';
import { errBox } from '../../core/error.js';
import { themeStyle } from '../../themes/theme.js';

const h = React.createElement;
const types = new Set(['grid','row','column','accordion','carousel','card-group','divider','spacer','text']);
const label = (value, fallback = '') => typeof value === 'string' ? value.slice(0, 4096) : fallback;
const container = { padding:'var(--ic-gap)', borderRadius:'var(--ic-radius)', minWidth:0, overflowWrap:'anywhere', font:'var(--ic-font)' };
const gap = 'var(--ic-gap)';
export function validateLayout(spec, kind) {
  let count = 0;
  function visit(input, depth, fallback) {
    if (++count > 120 || depth > 10) throw Error('布局规模或深度超限');
    if (typeof input === 'string') return { type:'text', text:label(input), children:[] };
    if (!isRecord(input)) throw Error('布局项必须是对象或文本');
    const type = input.type ?? fallback ?? 'text';
    if (!types.has(type)) throw Error('未知布局类型');
    if (input.children !== undefined && (!Array.isArray(input.children) || input.children.length > 24)) throw Error('每组最多 24 个布局项');
    return {
      type, title:label(input.title), text:label(input.text),
      theme:['light','dark','auto'].includes(input.theme) ? input.theme : 'auto',
      columns:Number.isInteger(input.columns) ? Math.min(6,Math.max(1,input.columns)) : 3,
      size:typeof input.size === 'number' ? Math.min(96,Math.max(0,input.size)) : 12,
      children:(input.children ?? []).map(item => visit(item,depth + 1)),
    };
  }
  return visit(spec,1,kind);
}

function Carousel({ children }) {
  const [index, setIndex] = React.useState(0);
  if (!children.length) return h('p', null, '暂无内容');
  return h('section', {'aria-label':'轮播内容'}, children[index], h('div', {style:{display:'flex',gap,alignItems:'center'}},
    h('button',{type:'button',disabled:index === 0,onClick:()=>setIndex(index - 1)},'上一项'),
    h('span',{'aria-live':'polite'},(index + 1) + ' / ' + children.length),
    h('button',{type:'button',disabled:index === children.length - 1,onClick:()=>setIndex(index + 1)},'下一项')));
}
function view(node, key) {
  const kids = node.children.map((child,index) => view(child,key + '.' + index));
  const title = node.title ? h('strong',null,node.title) : null;
  switch (node.type) {
    case 'divider': return h('hr',{key,style:{border:0,borderTop:'1px solid var(--ic-border)'}});
    case 'spacer': return h('div',{key,'aria-hidden':true,style:{height:node.size}});
    case 'text': return h('div',{key,style:{whiteSpace:'pre-wrap'}},title,node.text,kids);
    case 'accordion': return h('div',{key},title,node.text,kids.map((child,i)=>h('details',{key:i},
      h('summary',null,node.children[i].title || '第 ' + (i + 1) + ' 项'),child)));
    case 'carousel': return h(Carousel,{key},kids);
    default: {
      const grid = node.type === 'grid' || node.type === 'card-group';
      const layout = grid
        ? {display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,max(10rem,calc((100% - 60px) / ' + node.columns + '))),1fr))'}
        : {display:'flex', flexDirection:node.type === 'row' ? 'row' : 'column', flexWrap:'wrap'};
      return h('section',{key},title,node.text,h('div',{style:{...layout,gap}},kids.map((child,i)=>h('div',{
        key:i,style:node.type === 'card-group' ? {...container,border:'1px solid var(--ic-border)'} : {minWidth:0,maxWidth:'100%'},
      },child))));
    }
  }
}
export function Layout({ code, lang }) {
  try {
    const spec = validateLayout(parseJsonObject(code),lang);
    return h('div',{style:{...container,...themeStyle(spec.theme)}},view(spec,'root'));
  } catch (error) { return errBox('布局输入无效',error.message); }
}
export const layoutNames = [...types].filter(type => type !== 'text');

