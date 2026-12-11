import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS, isSafeKey } from '../../core/security.js';
import { parseJsonObject } from '../../core/parser.js';
const FLOW_EDGES = 400;
const valueText = (value, fallback = '') => typeof value === 'string' || typeof value === 'number' ? String(value).slice(0, 100) : fallback;
const nodeId = value => typeof value === 'string' || Number.isFinite(value) ? String(value) : '';

export function parseFlowNodes(nodesIn, edgesIn, title) {
  if (!Array.isArray(nodesIn) || !Array.isArray(edgesIn)) return null;
  if (nodesIn.length > LIMITS.flowNodes) return { tooMany: nodesIn.length };
  if (edgesIn.length > FLOW_EDGES) return { tooManyEdges: edgesIn.length };
  const byId = Object.create(null);
  const nodes = [];
  const edges = [];
  function put(id, raw) {
    if (!isSafeKey(id) || byId[id]) return;
    const item = { id, label: valueText(raw?.label,id), accent: raw?.accent === true,
      group: valueText(raw?.group), type: valueText(raw?.type) };
    byId[id] = item;
    nodes.push(item);
  }
  for (const raw of nodesIn) put(nodeId(raw?.id ?? raw), raw);
  for (const edge of edgesIn) {
    if (!edge || typeof edge !== 'object') continue;
    const [from, to, label] = Array.isArray(edge) ? edge : [edge.from, edge.to, edge.label];
    const a = nodeId(from), b = nodeId(to);
    if (!isSafeKey(a) || !isSafeKey(b)) continue;
    put(a);
    put(b);
    edges.push({from:a,to:b,label:valueText(label)});
    if (nodes.length > LIMITS.flowNodes) return { tooMany: nodes.length };
  }
  return nodes.length ? {title:valueText(title), nodes, edges, byId} : null;
}

function parseFlow(text) {
  var trimmed = text.trim();
  if (trimmed.charAt(0) === '{') {
    var j = parseJsonObject(trimmed);
    if (!j || !Array.isArray(j.nodes)) return null;
    return parseFlowNodes(j.nodes, j.edges || [], j.title);
  }
  var nodes = [];
  var byId = Object.create(null);
  var edges = [];
  var title = '';
  text.split('\n').forEach(function (raw) {
    var line = raw.trim();
    if (!line) return;
    if (line.charAt(0) === '#') { if (!title) title = line.replace(/^#+\s*/, ''); return; }
    var e = line.match(/^([^\s:>-]+)\s*(?:->|→)\s*([^\s:]+)\s*(?::\s*(.*))?$/);
    if (e) { edges.push({ from: e[1], to: e[2], label: (e[3] || '').trim() }); return; }
    var n = line.match(/^([^\s:!]+)\s*(!)?\s*:\s*(.+)$/);
    if (n && !byId[n[1]]) {
      byId[n[1]] = { id: n[1], label: n[3].trim(), accent: n[2] === '!' };
      nodes.push(byId[n[1]]);
    }
  });
  return parseFlowNodes(nodes, edges, title);
}

function parseMermaid(text) {
  var nodes = [];
  var byId = Object.create(null);
  var edges = [];
  function ensure(id, label) {
    if (!byId[id]) { byId[id] = { id: id, label: label || id, accent: false }; nodes.push(byId[id]); }
    else if (label) byId[id].label = label;
  }
  let group = '';
  const groups = new Map();
  text.split('\n').forEach(function (raw) {
    var line = raw.trim().replace(/;$/, '');
    if (!line) return;
    const subgraph = line.match(/^subgraph\s+(.+)$/i);
    if (subgraph) { group = subgraph[1].slice(0, 100); return; }
    if (/^end$/i.test(line)) { group = ''; return; }
    if (/^(graph|flowchart|%%|classDef|class\s|style\s|linkStyle|click\s)/i.test(line)) return;
    if (group) for (const id of line.match(/\b[\w-]+(?=[\[(\{])/g) || []) groups.set(id, group);
    var parts = line.split(/\s*(?:-->|---|==>|-\.->)\s*/);
    if (parts.length >= 2) {
      var prev = null;
      for (var k = 0; k < parts.length; k++) {
        var seg = parts[k].trim();
        var lab = '';
        var lm = seg.match(/^\|([^|]*)\|\s*(.*)$/);
        if (lm) { lab = lm[1].trim(); seg = lm[2].trim(); }
        if (!seg) continue;
        var nm = seg.match(/^([\w-]+)\s*(?:\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\})?$/);
        if (!nm) { prev = null; continue; }
        var label = nm[2] || nm[3] || nm[4] || '';
        ensure(nm[1], label);
        if (prev !== null) edges.push({ from: prev, to: nm[1], label: lab });
        prev = nm[1];
      }
      return;
    }
    var only = line.match(/^([\w-]+)\s*(?:\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\})$/);
    if (only) ensure(only[1], only[2] || only[3] || only[4] || '');
  });
  return parseFlowNodes(nodes.map(node => ({ ...node, group: groups.get(node.id) })), edges, '');
}

function layoutFlow(flow) {
  var CH = 13, PAD_X = 26, NODE_H = 40, V_GAP = 54, H_GAP = 26;
  function nodeW(n) {
    var len = 0;
    for (var i = 0; i < (n.label.length + (n.group ? n.group.length + 3 : 0)); i++) len += (n.label + n.group).charCodeAt(i) > 255 ? CH : 7;
    return Math.max(96, len + PAD_X * 2);
  }
  const layer = Object.create(null);
  const indegree = new Map(flow.nodes.map(node => [node.id, 0]));
  const outgoing = new Map(flow.nodes.map(node => [node.id, []]));
  for (const edge of flow.edges) {
    if (edge.from === edge.to) continue;
    outgoing.get(edge.from).push(edge.to);
    indegree.set(edge.to, indegree.get(edge.to) + 1);
  }
  const queue = flow.nodes.filter(node => indegree.get(node.id) === 0).map(node => node.id);
  for (const node of flow.nodes) layer[node.id] = 0;
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    for (const next of outgoing.get(id)) {
      layer[next] = Math.max(layer[next], layer[id] + 1);
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  // 环内（或环下游）节点永远不会入队，残留层 0 会把整张图塌成一行。
  var leftover = flow.nodes.filter(function (n) { return indegree.get(n.id) > 0; });
  if (leftover.length) {
    var settled = 0;
    flow.nodes.forEach(function (n) { if (indegree.get(n.id) === 0 && layer[n.id] > settled) settled = layer[n.id]; });
    leftover.forEach(function (n, index) { layer[n.id] = settled + 1 + index; });
  }
  var maxL = 0;
  flow.nodes.forEach(function (n) { if (layer[n.id] > maxL) maxL = layer[n.id]; });
  var rows = [];
  for (var L = 0; L <= maxL; L++) rows.push(flow.nodes.filter(function (n) { return layer[n.id] === L; }));
  var widest = 0;
  rows.forEach(function (r) {
    var w = 0;
    r.forEach(function (n) { w += nodeW(n) + H_GAP; });
    widest = Math.max(widest, w - H_GAP);
  });
  var canvasW = widest + 48;
  var canvasH = (maxL + 1) * NODE_H + maxL * V_GAP + 32;
  var pos = Object.create(null);
  rows.forEach(function (r, li) {
    var total = 0;
    r.forEach(function (n) { total += nodeW(n) + H_GAP; });
    total -= H_GAP;
    var x = (canvasW - total) / 2;
    var y = 16 + li * (NODE_H + V_GAP);
    r.forEach(function (n) {
      var w = nodeW(n);
      pos[n.id] = { x: x, y: y, w: w, h: NODE_H, cx: x + w / 2, cy: y + NODE_H / 2 };
      x += w + H_GAP;
    });
  });
  return { rows: rows, pos: pos, w: canvasW, h: canvasH };
}

export function arrowHead(x1, y1, x2, y2, color, size) {
  var dx = x2 - x1, dy = y2 - y1;
  var len = Math.sqrt(dx * dx + dy * dy) || 1;
  var ux = dx / len, uy = dy / len;
  var s = size || 8;
  var bx = x2 - ux * s, by = y2 - uy * s;
  var px = -uy, py = ux;
  return React.createElement('polygon', {
    points: x2 + ',' + y2 + ' ' + (bx + px * s * 0.5) + ',' + (by + py * s * 0.5) + ' ' + (bx - px * s * 0.5) + ',' + (by - py * s * 0.5),
    fill: color,
  });
}

function flowSvg(flow) {
  var lay = layoutFlow(flow);
  var EDGE = 'rgba(127,127,127,.6)';
  var kids = [];
  flow.edges.forEach(function (e, i) {
    var a = lay.pos[e.from], b = lay.pos[e.to];
    if (!a || !b) return;
    if (e.from === e.to) {
      // 自环：从右上角出、绕到右下角回，避免横线穿盒。
      var rx = a.x + a.w, ry = a.y + 8;
      kids.push(React.createElement('path', {
        key: 'els' + i, fill: 'none', stroke: EDGE, strokeWidth: 1.6,
        d: 'M' + rx + ',' + ry + ' C' + (rx + 34) + ',' + (a.y - 10) + ' ' + (rx + 34) + ',' + (a.y + a.h + 10) + ' ' + rx + ',' + (a.y + a.h - 8),
      }));
      kids.push(React.createElement('g', { key: 'eas' + i }, arrowHead(rx + 6, a.y + a.h + 6, rx, a.y + a.h - 8, EDGE)));
      return;
    }
    var x1, y1, x2, y2;
    if (Math.abs(a.cy - b.cy) < 1) { x1 = a.x + a.w; y1 = a.cy; x2 = b.x; y2 = b.cy; }
    else { x1 = a.cx; y1 = a.y + a.h; x2 = b.cx; y2 = b.y; }
    kids.push(React.createElement('line', { key: 'el' + i, x1: x1, y1: y1, x2: x2, y2: y2, stroke: EDGE, strokeWidth: 1.6 }));
    kids.push(React.createElement('g', { key: 'ea' + i }, arrowHead(x1, y1, x2, y2, EDGE)));
    if (e.label) {
      kids.push(React.createElement('text', {
        key: 'et' + i, x: (x1 + x2) / 2 + (x2 === x1 ? 24 : 8), y: (y1 + y2) / 2,
        fontSize: 12.5, fill: 'currentColor', opacity: 0.55, textAnchor: 'middle', dominantBaseline: 'middle',
      }, e.label));
    }
  });
  flow.nodes.forEach(function (n, i) {
    var p = lay.pos[n.id];
    if (!p) return;
    kids.push(React.createElement('rect', {
      key: 'nr' + i, x: p.x, y: p.y, width: p.w, height: p.h, rx: 9,
      fill: n.accent ? 'rgba(76,141,255,.16)' : 'rgba(127,127,127,.10)',
      stroke: n.accent ? 'rgba(76,141,255,.85)' : 'rgba(127,127,127,.45)',
      strokeWidth: 1.4,
    }));
    kids.push(React.createElement('text', {
      key: 'nt' + i, x: p.cx, y: p.cy + 1, fontSize: 14, fill: 'currentColor',
      textAnchor: 'middle', dominantBaseline: 'middle',
    }, n.group ? n.label + ' · ' + n.group : n.label));
  });
  return {
    box: React.createElement('svg', {
      key: 'svg', viewBox: '0 0 ' + lay.w + ' ' + lay.h, width: '100%',
      style: { maxWidth: lay.w + 'px', height: 'auto', display: 'block', color: 'inherit' }, role: 'img',
    }, kids),
    w: lay.w,
  };
}

export function FlowDiagram(props) {
  var flow = parseFlow(props && typeof props.code === 'string' ? props.code : '');
  if (!flow) return errBox('flow 围栏解析失败', 'DSL: a: 文字 / a -> b : 标签；或 JSON {nodes, edges}');
  if (flow.tooMany) return errBox('flow 节点超限', flow.tooMany + ' 个节点，上限 ' + LIMITS.flowNodes);
  if (flow.tooManyEdges) return errBox('flow 连线超限', '最多 400 条连线');
  var head = [];
  if (flow.title) head.push(React.createElement('div', { key: 't', style: { fontSize: '0.95em', opacity: 0.72, marginBottom: '7px' } }, flow.title));
  return React.createElement('div', { style: S.svgWrap }, head.concat([flowSvg(flow).box]));
}

export function MermaidDiagram(props) {
  var flow = parseMermaid(props && typeof props.code === 'string' ? props.code : '');
  if (!flow) return errBox('mermaid 解析失败', '支持 graph/flowchart：A[文字] -->|标签| B[文字]');
  if (flow.tooMany) return errBox('mermaid 节点超限', flow.tooMany + ' 个节点，上限 ' + LIMITS.flowNodes);
  if (flow.tooManyEdges) return errBox('mermaid 连线超限', '最多 400 条连线');
  return React.createElement('div', { style: S.svgWrap }, [flowSvg(flow).box]);
}

// ---------- chart ----------
