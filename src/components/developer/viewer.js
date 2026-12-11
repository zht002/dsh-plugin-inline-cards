import React from 'react';
import { parseDocument, visit } from 'yaml';
import { errBox } from '../../core/error.js';
import { safeData, isRecord } from '../../core/security.js';
import { parseJsonObject } from '../../core/parser.js';
import { S } from '../../themes/tokens.js';

const h = React.createElement;
const LOG_CAP = 500;
const TREE_CAP = 700;
const PREVIEW = 6000;
const HEX_CAP = 8192;
const mono = {whiteSpace:'pre-wrap',overflowWrap:'anywhere',margin:'0.35em 0',maxHeight:'22em',overflow:'auto'};
const logLevels = ['TRACE','DEBUG','INFO','WARN','ERROR','FATAL'];
export const developerNames = ['code','terminal','json','json-viewer','yaml','yaml-viewer','log','hex'];

function parseYaml(raw) {
  if (raw.split('\n', 601).length > 600 || (raw.match(/[\[\]{},]/g) ?? []).length > 1600) throw Error('YAML 结构超限');
  const doc = parseDocument(raw,{strict:true,uniqueKeys:true,prettyErrors:false});
  if (doc.errors.length || doc.warnings.length) throw Error('YAML 语法无效');
  visit(doc, {
    Alias() { throw Error('YAML 不支持别名'); },
    Node(_, node, path) {
      if (node.tag) throw Error('YAML 不支持自定义标签');
      if (path.length > 52) throw Error('YAML 嵌套超限');
    },
  });
  return safeData(doc.toJS({maxAliasCount:0}));
}

function findTree(value, needle) {
  let budget = TREE_CAP;
  function match(key,item,depth) {
    if (--budget < 0) return null;
    const object = item && typeof item === 'object';
    const scalar = object ? '' : (JSON.stringify(item) ?? 'null');
    const hit = (key+' '+scalar).toLowerCase().includes(needle);
    const children = object ? Object.entries(item).map(([name,child])=>match(name,child,depth+1)).filter(Boolean) : [];
    if (needle && !hit && !children.length) return null;
    const display = key ? key+': ' : '';
    if (!object) return h('div',{key,style:{overflowWrap:'anywhere'}},display+(scalar.length>600?scalar.slice(0,600)+'…':scalar));
    return h('details',{key,open:depth===0 || Boolean(needle)},
      h('summary',null,display+(Array.isArray(item)?'数组 · ':'对象 · ')+Object.keys(item).length),
      h('div',{style:{paddingInlineStart:'1em'}},children));
  }
  const tree = match('',value,0);
  return [tree ?? h('p',{key:'empty'},'没有匹配项'),budget<0?h('p',{key:'limit'},'树视图最多检查 700 个节点，可切换到格式化文本'):null];
}
function logRecords(raw) {
  if (raw.trimStart().startsWith('[')) {
    const parsed=parseJsonObject(raw);
    if (!Array.isArray(parsed)) throw Error('日志 JSON 必须为数组');
    if (parsed.length > LOG_CAP) throw Error('日志最多 500 行');
    return parsed.map(item=>{
      if (!isRecord(item) || typeof item.message!=='string') throw Error('日志项需要 message 字段');
      const level=typeof item.level==='string'?item.level.toUpperCase():'INFO';
      return {level:logLevels.includes(level)?level:'INFO',line:[typeof item.time==='string'?item.time:'',level,item.message].filter(Boolean).join(' ')};
    });
  }
  const lines=raw.trim().split('\n',LOG_CAP+1);
  if (lines.length > LOG_CAP) throw Error('日志最多 500 行');
  return lines.filter(Boolean).map(line=>{
    const match=line.match(/\b(TRACE|DEBUG|INFO|WARN|ERROR|FATAL)\b/i);
    return {level:match?match[1].toUpperCase():'INFO',line};
  });
}
function hexRows(raw) {
  const digits=raw.replace(/\s+/gu,'');
  if (!digits || digits.length%2 || !/^[0-9a-f]+$/i.test(digits)) throw Error('十六进制输入需要成对的字符 0–9、A–F');
  if (digits.length > HEX_CAP*2) throw Error('十六进制数据最多 8192 字节');
  return digits.toUpperCase().match(/.{1,32}/g).map((row,i)=>{
    const bytes=row.match(/../g);
    const chars=bytes.map(value=>{
      const byte=parseInt(value,16);
      return byte>=32 && byte<127?String.fromCharCode(byte):'.';
    }).join('');
    return (i*16).toString(16).padStart(6,'0')+'  '+bytes.join(' ').padEnd(47)+'  '+chars;
  });
}

function prepare(code, lang, structured) {
  try {
    if (structured) {
      const data=lang.startsWith('json')?safeData(JSON.parse(code)):parseYaml(code);
      return {data,formatted:JSON.stringify(data,null,2) ?? 'null'};
    }
    if (lang==='log') return {records:logRecords(code)};
    if (lang==='hex') return {rows:hexRows(code)};
    return {};
  } catch (error) { return {error:error.message}; }
}

export function DeveloperViewer({code,lang}) {
  const [query,setQuery]=React.useState('');
  const [level,setLevel]=React.useState('');
  const [expanded,setExpanded]=React.useState(false);
  const [rawView,setRawView]=React.useState(false);
  const [notice,setNotice]=React.useState('');
  const needle=query.trim().toLowerCase();
  let source=code;
  let viewer;
  const structured=lang==='json'||lang==='json-viewer'||lang==='yaml'||lang==='yaml-viewer';
  const prepared=React.useMemo(()=>prepare(code,lang,structured),[code,lang,structured]);
  if (prepared.error) return errBox(lang+' 输入无效',prepared.error);
  const search=(value)=>h('input',{type:'search','aria-label':'搜索内容',placeholder:'搜索',maxLength:100,value,onChange:event=>setQuery(event.currentTarget.value)});
  if (structured) {
    const {data,formatted}=prepared;
    const yaml=lang.startsWith('yaml');
    source=yaml && rawView?code:formatted;
    viewer=rawView?h('pre',{style:mono},source.slice(0,expanded?65536:PREVIEW))
      : h('div',{style:{maxHeight:'22em',overflow:'auto'}},findTree(data,needle));
  } else if (lang==='log' || lang==='hex') {
    const lines=lang==='log'?prepared.records.filter(item=>!level||item.level===level).map(item=>item.line):prepared.rows;
    const matches=lines.filter(line=>line.toLowerCase().includes(needle));
    if (lang==='hex') source=matches.join('\n');
    viewer=h('pre',{style:mono},matches.length ? matches.join('\n').slice(0,expanded?65536:PREVIEW) : '没有匹配项');
  } else {
    const matches=needle?code.split('\n').filter(item=>item.toLowerCase().includes(needle)).join('\n'):code;
    viewer=h('pre',{style:mono},h('code',null,matches.slice(0,expanded?65536:PREVIEW)));
  }
  return h('div',{style:S.svgWrap},
    h('div',{style:{display:'flex',gap:'0.5em',flexWrap:'wrap',alignItems:'center'}},
      h('strong',null,lang==='terminal'?'终端记录':lang),
      structured && rawView ? null : search(query),
      lang==='log' ? h('select',{'aria-label':'日志级别',value:level,onChange:event=>setLevel(event.currentTarget.value)},[
        h('option',{key:'all',value:''},'全部级别'),...logLevels.map(item=>h('option',{key:item,value:item},item)),
      ]) : null,
      structured ? h('button',{type:'button',onClick:()=>setRawView(!rawView)},rawView?'树视图':lang.startsWith('yaml')?'原始 YAML':'格式化 JSON') : null,
      h('button',{type:'button',onClick:async()=>{
        try { await navigator.clipboard.writeText(source); setNotice('已复制'); }
        catch { setNotice('无法写入剪贴板，可手动复制'); }
      }},'复制'),
      (code.length>PREVIEW || source.length>PREVIEW) && (!structured || rawView)
        ? h('button',{type:'button',onClick:()=>setExpanded(!expanded)},expanded?'折叠':'展开文本') : null,
      h('span',{role:'status'},notice)),
    viewer);
}
