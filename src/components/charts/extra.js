import React from 'react';
import { errBox } from '../../core/error.js';
import { LIMITS, isRecord } from '../../core/security.js';
import { S } from '../../themes/tokens.js';
import { svgDownload } from '../../utils/dom.js';

const h = React.createElement;
const colors = ['#5185d9','#3d9e73','#c08230','#cc6660','#9373d3','#339bac'];
export const extraCharts = ['radar','scatter','area','gauge','heatmap','donut'];
const W = 480, H = 276;
const L = 46, T = 22, R = 454, B = 235;
const label = (value, fallback = '') => ['string','number','boolean'].includes(typeof value) ? String(value).slice(0, 80) : fallback;
const text = (key, x, y, value) => h('text', {key,x,y,fill:'currentColor',fontSize:11,textAnchor:'middle'}, value);
const line = (key, x1, y1, x2, y2, stroke = 'currentColor') => h('line', {key,x1,y1,x2,y2,stroke,opacity:0.3});
const point = (key, x, y, value, fill) => h('circle', {key,cx:x,cy:y,r:4,fill,tabIndex:0,'aria-label':value}, h('title',null,value));
const format = value => Number(value.toPrecision(4)).toString();

function scale(values, start, end) {
  const magnitude = Math.max(...values.map(Math.abs), 1);
  const normalized = values.map(value => value / magnitude);
  const low = Math.min(0, ...normalized), high = Math.max(0, ...normalized);
  return value => low === high ? (start + end) / 2
    : start + (end - start) * ((value / magnitude - low) / (high - low));
}

function standardSeries(spec) {
  const input = spec.series ?? [{values:spec.values ?? []}];
  if (!Array.isArray(input) || input.length > 24) throw Error('最多支持 24 个系列');
  let total = 0;
  return input.map((item, index) => {
    const values = item?.values ?? item?.v;
    if (!Array.isArray(values)) throw Error('系列需要 values 数组');
    total += values.length;
    if (total > LIMITS.chartPoints) throw Error('数据点超限');
    return {values,name:label(item.name ?? item.n, '系列 ' + (index + 1)), color:colors[index % colors.length]};
  });
}

function grid(labels) {
  const kids = [];
  for (let i = 0; i <= 4; i++) kids.push(line('grid'+i, L, T+(B-T)*i/4, R, T+(B-T)*i/4));
  labels.forEach((item, i) => {
    if (i % Math.ceil(labels.length / 10) === 0) kids.push(text('label'+i,L+(R-L)*i/(labels.length-1 || 1),B+21,item.slice(0,12)));
  });
  return kids;
}

function cartesian(type, series, labels) {
  const all = series.flatMap(item => item.values);
  if (!all.length) return [];
  const scatter = type === 'scatter';
  if (scatter ? all.some(value => !Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite)) : !all.every(Number.isFinite)) throw Error('数据点格式无效');
  const height = scale(scatter ? all.map(value => value[1]) : all, B, T);
  const width = scatter ? scale(all.map(value => value[0]),L,R)
    : index => L + (R-L) * index / (Math.max(labels.length, ...series.map(item => item.values.length)) - 1 || 1);
  const kids = grid(scatter ? [] : labels);
  kids.push(line('zero',L,height(0),R,height(0)));
  if (scatter) kids.push(line('axis',width(0),T,width(0),B));
  series.forEach(({values,color,name}, s) => {
    const points = values.map((value, i) => scatter ? [width(value[0]),height(value[1])] : [width(i),height(value)]);
    if (!scatter && points.length > 1) {
      const polygon = [[points[0][0],height(0)],...points,[points.at(-1)[0],height(0)]];
      kids.push(h('polygon',{key:'area'+s, points:polygon.join(' '),fill:color,fillOpacity:0.18}));
      kids.push(h('polyline',{key:'line'+s, points:points.join(' '),fill:'none',stroke:color,strokeWidth:2}));
    }
    points.forEach(([x,y], i) => kids.push(point(s+'-'+i,x,y,name+' · '+(scatter?'('+values[i].join(', ')+')':(labels[i] ?? i+1)+'：'+values[i]),color)));
  });
  return kids;
}

function radar(series, labels) {
  if (labels.length < 3 || labels.length > 24) throw Error('雷达图需要 3–24 个轴标签');
  const data = series.flatMap(item => item.values);
  if (!data.length) return [];
  if (series.some(item => item.values.length !== labels.length) || data.some(value => !Number.isFinite(value) || value < 0)) throw Error('每个轴需要一个非负数值');
  const maximum = Math.max(...data, 1);
  const position = (i, radius) => [W/2 + radius*Math.sin(i*2*Math.PI/labels.length), H/2 - radius*Math.cos(i*2*Math.PI/labels.length)];
  const kids = labels.flatMap((item,i) => {
    const [x,y] = position(i,92);
    return [line('axis'+i,W/2,H/2,x,y),text('label'+i,...position(i,110),item.slice(0,12))];
  });
  for (let level=1; level<=4; level++) kids.push(h('polygon',{key:'grid'+level,points:labels.map((_,i)=>position(i,23*level)).join(' '),fill:'none',stroke:'currentColor',opacity:0.2}));
  series.forEach(({values,color,name}, s) => {
    const coords = values.map((value,i)=>position(i,92*(value/maximum)));
    kids.push(h('polygon',{key:'series'+s,points:coords.join(' '),fill:color,fillOpacity:0.18,stroke:color}));
    coords.forEach(([x,y],i)=>kids.push(point(s+'-'+i,x,y,name+' · '+labels[i]+'：'+values[i],color)));
  });
  return kids;
}

function heatmap(series, labels) {
  if (!series.some(item => item.values.length)) return [];
  const cols = Math.max(labels.length, ...series.map(item => item.values.length));
  const values = series.flatMap(item => item.values);
  if (!values.every(Number.isFinite)) throw Error('热力图只接受有限数值');
  const alpha = scale(values,0.13,1);
  const cw = (R-L)/cols, ch = (B-T)/series.length;
  const kids = [];
  series.forEach(({values,name},s) => {
    kids.push(text('row'+s,L/2,T+ch*(s+0.65),name.slice(0,8)));
    values.forEach((value,i) => {
      const title = name+' · '+(labels[i] ?? (i+1))+'：'+value;
      const x = L+i*cw, y = T+s*ch;
      kids.push(h('rect',{key:s+'-'+i,x,y,width:cw,height:ch,fill:colors[0],fillOpacity:alpha(value),tabIndex:0,'aria-label':title},h('title',null,title)));
      if (cw >= 35 && ch >= 17) kids.push(text('value'+s+'-'+i,x+cw/2,y+ch*0.65,format(value)));
    });
  });
  labels.forEach((item,i)=>{ if (i%Math.ceil(cols/12)===0) kids.push(text('col'+i,L+cw*(i+0.5),B+18,item.slice(0,10))); });
  return kids;
}

function ring(type,spec,series,labels) {
  const gauge = type === 'gauge';
  if (gauge) {
    const {value,min=0,max=100} = spec;
    if (![value,min,max].every(Number.isFinite) || max <= min || value < min || value > max) throw Error('仪表值必须在有效范围内');
    const magnitude = Math.max(Math.abs(min),Math.abs(max),1);
    const lower = min/magnitude, span = max/magnitude-lower;
    const part = span ? (value/magnitude-lower)/span : 0;
    return [
      h('path',{key:'range',d:'M 151 163 A 89 89 0 0 1 329 163',fill:'none',stroke:'currentColor',opacity:0.16,strokeWidth:24,pathLength:100}),
      h('path',{key:'gauge',d:'M 151 163 A 89 89 0 0 1 329 163',fill:'none',stroke:colors[0],strokeWidth:24,pathLength:100,strokeDasharray:(part*100)+' 100',tabIndex:0,'aria-label':String(value)},h('title',null,String(value))),
      text('value',240,149,format(value)),text('min',151,194,format(min)),text('max',329,194,format(max)),
    ];
  }
  const values = series[0]?.values ?? [];
  if (values.some(value => !Number.isFinite(value) || value < 0)) throw Error('环形图只接受非负数值');
  const peak = Math.max(...values,0);
  if (!peak) return [];
  const total = values.reduce((sum,value)=>sum+value/peak,0);
  let offset = 0;
  return values.map((value,i) => {
    const portion = 100*(value/peak)/total;
    if (!portion) return null;
    const title = (labels[i] ?? (i+1))+'：'+value+' ('+format(portion)+'%)';
    const node = h('circle',{key:i,cx:240,cy:126,r:76,fill:'none',stroke:colors[i%colors.length],strokeWidth:38,pathLength:100,
      transform:'rotate(-90 240 126)',strokeDasharray:portion+' 100',strokeDashoffset:-offset,tabIndex:0,'aria-label':title},h('title',null,title));
    offset += portion;
    return node;
  }).filter(Boolean);
}

export function renderExtra(type, spec) {
  try {
    if (!isRecord(spec)) throw Error('图表需要 JSON 对象');
    if (spec.labels !== undefined && (!Array.isArray(spec.labels) || spec.labels.length > LIMITS.chartPoints)) throw Error('标签格式无效或超限');
    const labels = (spec.labels ?? []).map(value=>label(value));
    const series = type === 'gauge' ? [] : standardSeries(spec);
    const kids = type === 'radar' ? radar(series,labels) : type === 'heatmap' ? heatmap(series,labels)
      : type === 'gauge' || type === 'donut' ? ring(type,spec,series,labels) : cartesian(type,series,labels);
    if (!kids.length) return errBox('图表数据为空', '');
    const legend = type === 'donut' ? series[0].values.map((value,i)=>({color:colors[i%colors.length],name:(labels[i]??(i+1))+' · '+value}))
      : type === 'heatmap' ? [] : series;
    const title = label(spec.title,type);
    return h('div',{style:S.svgWrap},
      h('strong',null,title),
      h('svg',{viewBox:'0 0 '+W+' '+H,width:'100%',style:{display:'block',height:'auto',maxWidth:'760px'},role:'img','aria-label':title},kids),
      legend.length ? h('ul',{style:{display:'flex',flexWrap:'wrap',gap:'0.5rem 1rem',listStyle:'none',padding:0}},
        legend.slice(0,24).map(({name,color},i)=>h('li',{key:i},h('span',{style:{color},'aria-hidden':true},'■ '),name))) : null,
      svgDownload());
  } catch (error) { return errBox(type+' 图表输入无效',error.message); }
}
