import React from 'react';
import { parseJsonObject } from '../../core/parser.js';
import { isRecord, safeUrl } from '../../core/security.js';
import { errBox } from '../../core/error.js';
import sampleImage from './samples/landscape.png';
import sampleVideo from './samples/landscape.webm';
import sampleAudio from './samples/tones.mp3';

const h = React.createElement;
const mediaNames = {image:'图片', video:'视频', audio:'音频'};
const samples = {image:sampleImage, video:sampleVideo, audio:sampleAudio};
const exampleOrigins = new Set(['https://example.com','https://www.example.com']);
const extensions = {
  image:/\.(?:png|jpe?g|gif|webp|avif|svg|bmp|ico)$/i,
  video:/\.(?:mp4|m4v|webm|ogv|mov)$/i,
  audio:/\.(?:mp3|wav|m4a|aac|ogg|oga|opus|flac)$/i,
};

function mediaType(lang, declared, pathname) {
  if (lang !== 'media') return lang;
  if (declared === undefined || (typeof declared === 'string' && !declared.trim())) {
    return Object.keys(extensions).find(type=>extensions[type].test(pathname));
  }
  if (typeof declared !== 'string') return undefined;
  const type = declared.trim().toLowerCase();
  if (type === 'img') return 'image';
  const name = type.match(/^(image|audio|video)\/[a-z0-9.+-]+$/)?.[1] ?? type;
  return Object.hasOwn(mediaNames,name) ? name : undefined;
}

export function Media({ code, lang }) {
  const [phase,setPhase] = React.useState('idle');
  React.useEffect(()=>{
    if (phase !== 'loading') return;
    const timer = setTimeout(()=>setPhase(current=>current==='loading' ? 'timeout' : current),20000);
    return ()=>clearTimeout(timer);
  },[phase]);

  const spec = parseJsonObject(code);
  if (!isRecord(spec)) return errBox('媒体围栏需要 JSON 对象','请填写 src。');
  let url;
  try { url = new URL(safeUrl(spec.src)); }
  catch { return errBox('媒体地址无效','请填写指向文件的 HTTPS 地址。'); }
  const type = mediaType(lang,spec.type,url.pathname);
  if (!type) return errBox('无法识别媒体类型','请将 type 设为 image、video 或 audio，或者使用带有明确文件后缀的链接。');

  const name = mediaNames[type];
  const example = exampleOrigins.has(url.origin);
  const alt = typeof spec.alt === 'string' && spec.alt.trim() ? spec.alt : name;
  const title = typeof spec.title === 'string' && spec.title.trim() ? spec.title : alt;
  const theme = ['light','dark'].includes(spec.theme) ? spec.theme : 'auto';
  const active = phase === 'loading' || phase === 'ready';
  const failed = phase === 'error' || phase === 'timeout';
  const ready = ()=>setPhase(current=>current==='loading' ? 'ready' : current);
  const error = ()=>setPhase(current=>current==='loading' || current==='ready' ? 'error' : current);
  const attributes = {src:example ? samples[type] : url.href, hidden:phase!=='ready', className:'dshic-media-asset', onError:error};
  const asset = type === 'image'
    ? h('img',{...attributes,alt:example?'暮色下的山脊':alt,decoding:'async',referrerPolicy:'no-referrer',onLoad:ready})
    : h(type,{...attributes,'aria-label':title,controls:true,preload:'metadata',playsInline:type==='video'?true:undefined,onLoadedMetadata:ready});
  return h('figure',{className:'dshic-media','data-layout-theme':theme},
    h('figcaption',null,title,example && h('span',{className:'dshic-media-source'},'内置示例')),
    active && asset,
    phase === 'loading' && h('div',{role:'status',className:'dshic-media-message'},'正在加载'+name+'…'),
    failed && h('div',{role:'alert',className:'dshic-media-message'},
      h('strong',null,name+(phase==='timeout' ? '加载超时' : '加载失败')),
      h('div',null,example ? '请重新加载内置示例。' : '请检查链接是否指向可访问的媒体文件，或换一个浏览器支持的格式。')),
    h('div',{className:'dshic-media-actions'},
      !active && h('button',{type:'button',onClick:()=>setPhase('loading')},failed ? '重试加载' : example ? '加载内置示例' : '加载媒体 · '+url.hostname),
      phase !== 'idle' && h('button',{type:'button',onClick:()=>setPhase('idle')},'关闭媒体')));
}
