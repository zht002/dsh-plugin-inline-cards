import React from 'react';
import { parseJsonObject } from '../../core/parser.js';
import { errBox } from '../../core/error.js';
import { parseFlowNodes, arrowHead } from './flow.js';
import { S } from '../../themes/tokens.js';

const h = React.createElement;
const ink = 'currentColor';
const edgeColor = '#758399';
const nodeW = 126, nodeH = 40;
const W = 720;
const graphNames = { network:'网络拓扑',architecture:'系统架构',dependency:'依赖关系',sequence:'时序图' };
export const engineeringNames = Object.keys(graphNames);

function svgText(key,x,y,value,extra={}) {
  return h('text',{key,x,y,fill:ink,fontSize:12,textAnchor:'middle',...extra},value);
}
function rectNode(node,x,y) {
  const color = node.type === 'storage' ? '#43879a' : node.type === 'client' ? '#6784c4' : '#7f729d';
  return h('g',{key:node.id},[
    h('title',{key:'title'},[node.label,node.type].filter(Boolean).join(' · ')),
    h('rect',{key:'box',x,y,width:nodeW,height:nodeH,rx:8,fill:color,fillOpacity:0.19,stroke:color}),
    svgText('label',x+nodeW/2,y+(node.type?16:24),node.label.slice(0,16),{fontWeight:600}),
    node.type ? svgText('type',x+nodeW/2,y+32,node.type.slice(0,15),{fontSize:10,opacity:0.72}) : null,
  ]);
}
function connection(edge,a,b,i,dashed=false) {
  const label = edge.label.slice(0,26);
  return h('g',{key:'edge'+i},[
    edge.label ? h('title',{key:'tip'},edge.label) : null,
    h('line',{key:'line',x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:edgeColor,strokeDasharray:dashed?'4 3':undefined}),
    h('g',{key:'arrow'},arrowHead(...a,...b,edgeColor)),
    label ? svgText('label',(a[0]+b[0])/2,(a[1]+b[1])/2-6,label,{paintOrder:'stroke',stroke:'var(--dshic-bg, light-dark(#fff,#1d2534))',strokeWidth:3}) : null,
  ]);
}
function sequence(model) {
  const width = Math.max(W,model.nodes.length*148);
  const height = 100+model.edges.length*42;
  const step = width/model.nodes.length;
  const actors = new Map();
  const parts = [];
  model.nodes.forEach((node,i)=>{
    const x = step*(i+0.5);
    actors.set(node.id,x);
    parts.push(h('line',{key:'lifeline'+i,x1:x,x2:x,y1:54,y2:height-18,stroke:edgeColor,strokeDasharray:'4 4'}));
    parts.push(rectNode(node,x-nodeW/2,12));
  });
  model.edges.forEach((edge,i)=>{
    const a=actors.get(edge.from), b=actors.get(edge.to), y=76+i*42;
    if (a === b) {
      parts.push(h('path',{key:'loop'+i,d:'M '+a+' '+(y-14)+' h 24 v 14 h -24',fill:'none',stroke:edgeColor}));
      parts.push(connection(edge,[a+24,y],[a,y],i));
    } else parts.push(connection(edge,[a,y],[b,y],i));
  });
  return {width,height,parts};
}
function graph(model,network) {
  const groups = new Map();
  for (const node of model.nodes) {
    if (!groups.has(node.group)) groups.set(node.group, []);
    groups.get(node.group).push(node);
  }
  const locations = new Map();
  const backgrounds = [];
  let y = 20;
  for (const [label,nodes] of groups) {
    if (label) {
      // 环形排布要占 320 高，网格才按每行 92 算；混用会让节点跑出组框。
      const ringLayout = network && groups.size === 1 && nodes.length > 2 && nodes.length <= 8;
      const height = (ringLayout ? 320 : Math.ceil(nodes.length/4)*92) + 37;
      backgrounds.push(h('rect',{key:'group-'+label,x:18,y,width:W-36,height,rx:9,stroke:edgeColor,strokeOpacity:0.4,fill:'none'}));
      backgrounds.push(svgText('name-'+label,36,y+19,label.slice(0,45),{textAnchor:'start'}));
      y += 32;
    }
    nodes.forEach((node,i)=>{
      const ring = network && groups.size === 1 && nodes.length > 2 && nodes.length <= 8;
      const angle = 2*Math.PI*i/nodes.length - Math.PI/2;
      const x = ring ? W/2+272*Math.cos(angle)-nodeW/2 : 40+(i%4)*169;
      const top = ring ? y+145+120*Math.sin(angle) : y+Math.floor(i/4)*92;
      locations.set(node.id,[x,top]);
    });
    y += network && groups.size === 1 && nodes.length > 2 && nodes.length <= 8 ? 320 : Math.ceil(nodes.length/4)*92;
    if (label) y += 22;
  }
  const endpoint = ([x,y],[tx,ty]) => {
    const dx=tx-x, dy=ty-y;
    const scale=Math.max(Math.abs(dx)/(nodeW/2),Math.abs(dy)/(nodeH/2),1);
    return [x+nodeW/2+dx/scale,y+nodeH/2+dy/scale];
  };
  const edges=model.edges.flatMap((edge,i)=>{
    const a=locations.get(edge.from),b=locations.get(edge.to);
    if (edge.from === edge.to) {
      const [x,y] = a;
      return [h('path',{key:'loop'+i,d:'M '+(x+nodeW)+' '+(y+10)+' h 18 v 20 h -18',fill:'none',stroke:edgeColor}),
        connection(edge,[x+nodeW+18,y+30],[x+nodeW,y+30],i)];
    }
    return [connection(edge,endpoint(a,b),endpoint(b,a),i)];
  });
  return {width:W,height:y,parts:[...backgrounds,...edges,...model.nodes.map(node=>rectNode(node,...locations.get(node.id)))]};
}

export function EngineeringDiagram({code,lang}) {
  const [view,setView] = React.useState({zoom:1,x:0,y:0});
  const [grab,setGrab] = React.useState(null);
  const spec=parseJsonObject(code);
  const model=spec && parseFlowNodes(spec.nodes ?? [],spec.edges ?? [],spec.title);
  if (!model) return errBox('工程图需要有效节点和连线', '');
  if (model.tooMany || model.tooManyEdges || model.nodes.length > 64 || model.edges.length > 140 || (lang === 'sequence' && model.nodes.length > 16)) {
    return errBox('图形规模超限', '请按组拆分。图形上限为 64 个节点、140 条连线，时序最多 16 个参与者');
  }
  const {width,height,parts}=lang === 'sequence' ? sequence(model) : graph(model,lang === 'network');
  const interactive=spec.interactive === true;
  const title=model.title || graphNames[lang];
  const zoom=by=>setView(current=>({...current,zoom:Math.min(4,Math.max(1,current.zoom+by))}));
  const handlers = interactive ? {
    onPointerDown(event) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const size=event.currentTarget.getBoundingClientRect();
      setGrab({x:event.clientX,y:event.clientY,vx:view.x,vy:view.y,factor:width/(Math.max(1,size.width)*view.zoom)});
    },
    onPointerMove(event) {
      if (!grab) return;
      const bound=(value,extent)=>Math.max(-extent,Math.min(extent,value));
      setView(current=>({...current,x:bound(grab.vx+(event.clientX-grab.x)*grab.factor,width),y:bound(grab.vy+(event.clientY-grab.y)*grab.factor,height)}));
    },
    onPointerUp:()=>setGrab(null),onPointerCancel:()=>setGrab(null),onLostPointerCapture:()=>setGrab(null),
  } : {};
  return h('div',{style:S.svgWrap},
    h('strong',null,title),
    h('div',{style:{margin:'0.25em 0',display:'flex',gap:'0.25em'}},
      h('button',{type:'button',onClick:()=>zoom(-0.25),disabled:view.zoom<=1,'aria-label':'缩小'},'−'),
      h('button',{type:'button',onClick:()=>zoom(0.25),disabled:view.zoom>=4,'aria-label':'放大'},'+'),
      h('button',{type:'button',onClick:()=>setView({zoom:1,x:0,y:0})},'复位')),
    h('svg',{viewBox:'0 0 '+width+' '+height,width:'100%',style:{maxHeight:'65vh',display:'block',touchAction:interactive?'none':undefined},role:'img','aria-label':title,...handlers},
      h('g',{transform:'scale('+view.zoom+') translate('+view.x+' '+view.y+')'},parts)));
}
