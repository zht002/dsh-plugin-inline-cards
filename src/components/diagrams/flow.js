import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS } from '../../core/security.js';
import { parseJsonObject, expandAliases } from '../../core/parser.js';
function parseFlowNodes(nodesIn, edgesIn, title) {
  var byId = {};
  var nodes = [];
  (nodesIn || []).forEach(function (raw) {
    var n = typeof raw === 'string' ? { id: raw, label: raw } : raw;
    if (!n || n.id == null) return;
    var id = String(n.id);
    if (byId[id]) return;
    byId[id] = { id: id, label: String(n.label != null ? n.label : id), accent: !!n.accent };
    nodes.push(byId[id]);
  });
  var edges = (edgesIn || []).map(function (e) {
    if (Array.isArray(e)) return { from: String(e[0]), to: String(e[1]), label: e[2] ? String(e[2]) : '' };
    return { from: String(e.from), to: String(e.to), label: e.label ? String(e.label) : '' };
  }).filter(function (e) { return e.from && e.to; });
  edges.forEach(function (e) {
    [e.from, e.to].forEach(function (id) {
      if (!byId[id]) { byId[id] = { id: id, label: id, accent: false }; nodes.push(byId[id]); }
    });
  });
  if (!nodes.length) return null;
  if (nodes.length > LIMITS.flowNodes) return { tooMany: nodes.length };
  return { title: title || '', nodes: nodes, edges: edges, byId: byId };
}

function parseFlow(text) {
  var trimmed = text.trim();
  if (trimmed.charAt(0) === '{') {
    var j = parseJsonObject(trimmed);
    if (!j || !Array.isArray(j.nodes)) return null;
    return parseFlowNodes(j.nodes, j.edges || [], j.title);
  }
  var nodes = [];
  var byId = {};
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
  var byId = {};
  var edges = [];
  function ensure(id, label) {
    if (!byId[id]) { byId[id] = { id: id, label: label || id, accent: false }; nodes.push(byId[id]); }
    else if (label) byId[id].label = label;
  }
  text.split('\n').forEach(function (raw) {
    var line = raw.trim().replace(/;$/, '');
    if (!line) return;
    if (/^(graph|flowchart|%%|subgraph|end\b|classDef|class\s|style\s|linkStyle|click\s)/i.test(line)) return;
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
  if (!nodes.length) return null;
  if (nodes.length > LIMITS.flowNodes) return { tooMany: nodes.length };
  return { title: '', nodes: nodes, edges: edges, byId: byId };
}

function layoutFlow(flow) {
  var CH = 13, PAD_X = 26, NODE_H = 40, V_GAP = 54, H_GAP = 26;
  function nodeW(n) {
    var len = 0;
    for (var i = 0; i < n.label.length; i++) len += n.label.charCodeAt(i) > 255 ? CH : 7;
    return Math.max(96, len + PAD_X * 2);
  }
  var layer = {};
  flow.nodes.forEach(function (n) { layer[n.id] = undefined; });
  var roots = flow.nodes.filter(function (n) {
    return !flow.edges.some(function (e) { return e.to === n.id; });
  });
  if (!roots.length) roots = [flow.nodes[0]];
  roots.forEach(function (n) { layer[n.id] = 0; });
  var guard = 0;
  var changed = true;
  while (changed && guard++ < 400) {
    changed = false;
    flow.nodes.forEach(function (n) { if (layer[n.id] === undefined) { layer[n.id] = 0; changed = true; } });
    flow.edges.forEach(function (e) {
      if (layer[e.from] === undefined) return;
      var want = layer[e.from] + 1;
      if (layer[e.to] === undefined || layer[e.to] < want) {
        layer[e.to] = Math.min(want, flow.nodes.length - 1);
        changed = true;
      }
    });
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
  var pos = {};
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

function arrowHead(x1, y1, x2, y2, color, size) {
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
    }, n.label));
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
  var head = [];
  if (flow.title) head.push(React.createElement('div', { key: 't', style: { fontSize: '0.95em', opacity: 0.72, marginBottom: '7px' } }, flow.title));
  return React.createElement('div', { style: S.svgWrap }, head.concat([flowSvg(flow).box]));
}

export function MermaidDiagram(props) {
  var flow = parseMermaid(props && typeof props.code === 'string' ? props.code : '');
  if (!flow) return errBox('mermaid 解析失败', '支持 graph/flowchart：A[文字] -->|标签| B[文字]');
  if (flow.tooMany) return errBox('mermaid 节点超限', flow.tooMany + ' 个节点，上限 ' + LIMITS.flowNodes);
  return React.createElement('div', { style: S.svgWrap }, [flowSvg(flow).box]);
}

// ---------- chart ----------
