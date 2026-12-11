import React from 'react';
import { parseJsonObject } from '../../core/parser.js';
import { isRecord, safeUrl } from '../../core/security.js';
import { errBox } from '../../core/error.js';
import { themeStyle } from '../../themes/theme.js';

const h = React.createElement;
const statuses = {ok:'success',success:'success',warn:'warning',warning:'warning',error:'error',err:'error'};
const content = value => typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value);
const shell = {padding:12, border:'1px solid var(--ic-border)',borderRadius:'var(--ic-radius)',overflowWrap:'anywhere',minWidth:0};
export function Structured({ code, lang }) {
  const spec = parseJsonObject(code);
  if (!isRecord(spec)) return errBox('展示组件需要 JSON 对象','');
  const items = Array.isArray(spec.items) ? spec.items : lang === 'key-value' && isRecord(spec.values)
    ? Object.entries(spec.values).map(([label,value])=>({label,value})) : [spec];
  if (items.length > 100 || items.some(item=>!isRecord(item))) return errBox('展示数据格式或数量无效','');
  return h('section', { style:{...shell,...themeStyle(spec.theme)} },
    typeof spec.title === 'string' && h('h4',null,spec.title),
    h('dl',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,12rem),1fr))',gap:'var(--ic-gap)',margin:0}},
      items.map((item,index)=>{
        const status = Object.hasOwn(statuses,item.status) ? statuses[item.status] : null;
        const numeric = Number.isFinite(item.value);
        const max = Number.isFinite(item.max) && item.max > 0 ? item.max : 100;
        if (lang === 'progress' && !numeric) return h('div',{key:index},'进度需要数值');
        return h('div',{key:index},h('dt',null,content(item.label ?? item.name)),
          h('dd',{style:{margin:'4px 0',fontSize:lang.startsWith('metric')?'1.4em':undefined,color:status?'var(--ic-'+status+')':undefined}},
            lang === 'progress' && h('progress',{value:Math.min(max,Math.max(0,item.value)),max,'aria-label':content(item.label) || '进度',style:{width:'100%'}}),
            content(item.value ?? item.status), item.unit && ' ' + content(item.unit)));
      })));
}

export function Media({ code, lang }) {
  const [opened,setOpened] = React.useState(false);
  const spec = parseJsonObject(code);
  if (!isRecord(spec)) return errBox('媒体围栏需要 JSON 对象','');
  const tag = lang === 'media' ? spec.type : lang;
  if (!['image','video','audio'].includes(tag)) return errBox('未知媒体类型','');
  let src;
  try { src = safeUrl(spec.src); } catch { return errBox('媒体地址无效','只支持 HTTPS 地址'); }
  const alt = typeof spec.alt === 'string' ? spec.alt : '回复中的媒体';
  const element = tag === 'image' ? 'img' : tag;
  return h('figure',{style:{...shell,...themeStyle(spec.theme),margin:0}},
    typeof spec.title === 'string' && h('figcaption',null,spec.title),
    opened ? h(element,{src,alt,controls:tag!=='image',preload:tag==='image'?undefined:'none',
      referrerPolicy:'no-referrer',style:{maxWidth:'100%',height:'auto'}})
      : h('button',{type:'button',onClick:()=>setOpened(true)},'加载媒体 · '+new URL(src).hostname),
    opened && h('button',{type:'button',onClick:()=>setOpened(false)},'关闭媒体'));
}

