import React from 'react';
import { parseJsonObject } from '../../core/parser.js';
import { isRecord } from '../../core/security.js';
import { errBox } from '../../core/error.js';

const h = React.createElement;
const types = new Set(['grid','row','column','accordion','carousel','card-group','divider','spacer','text']);
const label = (value, fallback = '') => typeof value === 'string' ? value.slice(0, 4096) : fallback;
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
  const page = Math.min(index, children.length - 1);
  return h('section', {'aria-label':'轮播内容'},
    h('div',{className:'dshic-layout-slide'},children[page]),
    h('div',{className:'dshic-layout-controls'},
      h('button',{type:'button',disabled:page === 0,onClick:()=>setIndex(page - 1)},'上一项'),
      h('span',{'aria-live':'polite','aria-atomic':true},(page + 1) + ' / ' + children.length),
      h('button',{type:'button',disabled:page === children.length - 1,onClick:()=>setIndex(page + 1)},'下一项')));
}

function view(node, key, showTitle = true) {
  const title = showTitle && node.title ? h('strong',{className:'dshic-layout-title'},node.title) : null;
  const body = node.text ? h('div',{className:'dshic-layout-text'},node.text) : null;
  const kids = node.children.map((child,index) => view(child,index,node.type !== 'accordion'));
  const box = {key,className:'dshic-layout-content'};
  switch (node.type) {
    case 'divider': return h('hr',{key,className:'dshic-layout-divider'});
    case 'spacer': return h('div',{key,'aria-hidden':true,style:{height:node.size}});
    case 'text': return h('div',box,title,body,kids);
    case 'accordion': return h('div',box,title,body,
      h('div',{className:'dshic-layout-accordion'},kids.map((child,i)=>h('details',{key:i},
        h('summary',null,node.children[i].title || '第 ' + (i + 1) + ' 项'),
        h('div',{className:'dshic-layout-details'},child)))));
    case 'carousel': return h('div',box,title,body,h(Carousel,null,kids));
    default: {
      return h('div',box,title,body,kids.length > 0 && h('div',{
        className:'dshic-layout-items','data-layout-items':node.type,style:{'--dshic-columns':node.columns},
      },kids.map((child,i)=>h('div',{key:i,className:'dshic-layout-item'},child))));
    }
  }
}
export function Layout({ code, lang }) {
  try {
    const spec = validateLayout(parseJsonObject(code),lang);
    return h('div',{
      className:'dshic-layout','data-layout-kind':spec.type,'data-layout-theme':spec.theme,
    },view(spec,'root'));
  } catch (error) { return errBox('布局输入无效',error.message); }
}
export const layoutNames = [...types].filter(type => type !== 'text');

