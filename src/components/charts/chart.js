import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS, isRecord } from '../../core/security.js';
import { parseJsonObject } from '../../core/parser.js';
import { extraCharts, renderExtra } from './extra.js';
import { svgDownload } from '../../utils/dom.js';
var PALETTE = ['rgba(76,141,255,.85)', 'rgba(62,207,142,.85)', 'rgba(201,134,26,.85)', 'rgba(214,83,79,.85)', 'rgba(150,110,220,.85)', 'rgba(80,180,200,.85)'];

function arcPath(cx, cy, r, a0, a1) {
  var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
  var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  var large = (a1 - a0) > Math.PI ? 1 : 0;
  return 'M ' + cx + ' ' + cy + ' L ' + x0 + ' ' + y0 + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1 + ' ' + y1 + ' Z';
}

function measurePx(str, fontSize) {
  var w = 0;
  for (var i = 0; i < str.length; i++) w += str.charCodeAt(i) > 255 ? fontSize : fontSize * 0.56;
  return w;
}

export function Chart(props) {
  const [hover, setHover] = React.useState(null);
  var spec = parseJsonObject(props && typeof props.code === 'string' ? props.code : '');
  if (!isRecord(spec)) return errBox('chart 需要 JSON', '{"type":"bar|line|pie","labels":["A","B"],"series":[{"name":"x","values":[1,2]}]}');
  const requested = props.lang === 'chart' || !props.lang ? spec.type : props.lang;
  if (extraCharts.includes(requested)) return renderExtra(requested, spec);
  const type = requested === 'line' || requested === 'pie' ? requested : 'bar';
  const label = value => ['string','number','boolean'].includes(typeof value) ? String(value).slice(0, 80) : '';
  const labels = Array.isArray(spec.labels) ? spec.labels.map(label) : [];
  const seriesIn = Array.isArray(spec.series) && spec.series.length ? spec.series : [{ name: spec.name || '', values: spec.values || [] }];
  if (labels.length > LIMITS.chartPoints || seriesIn.length > 24) return errBox('chart 数据点超限', '系列最多 24 个');
  const series = [];
  let totalPoints = 0;
  for (const item of seriesIn) {
    if (!isRecord(item)) continue;
    const values = item.values ?? item.v ?? [];
    if (!Array.isArray(values)) continue;
    totalPoints += values.length;
    if (totalPoints > LIMITS.chartPoints) return errBox('chart 数据点超限', totalPoints + ' 点，上限 ' + LIMITS.chartPoints);
    const numeric = values.map(value => typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN);
    if (!numeric.every(Number.isFinite)) return errBox('chart 数据无效', '数值必须有限');
    series.push({name: label(item.name ?? item.n), values: numeric});
  }
  if (!labels.length || !totalPoints) return errBox('chart 数据为空', '需要 labels 与 series[].values');
  const title = label(spec.title);
  const labelCount = Math.max(labels.length, ...series.map(item => item.values.length));

  var W = Math.max(380, Math.min(920, labelCount * 72 + 80));
  var H = 250;
  var padL = 46, padR = 18, padB = 40, padT = (series.length > 1 || series[0].name) ? 40 : 24;
  var innerW = W - padL - padR, innerH = H - padT - padB;
  const all = series.flatMap(item => item.values);
  const magnitude = Math.max(1, ...all.map(Math.abs));
  const range = all.map(value => value / magnitude);
  const minV = Math.min(0, ...range);
  const maxV = Math.max(0, ...range);
  const top = maxV === minV ? 1 : maxV;
  const yOf = value => padT + (top - value / magnitude) / (top - minV) * innerH;
  const zero = yOf(0);
  var kids = [];
  var head = [];
  if (title) head.push(React.createElement('div', { key: 't', style: { fontSize: '0.95em', opacity: 0.7, marginBottom: '6px' } }, title));

  function tipText(label, name, value) {
    return (label ?? ('')) + '：' + value + (name && series.length > 1 ? '（' + name + '）' : '');
  }
  function isHot(si, i) { return hover && hover.si === si && hover.i === i; }
  function show(si, i, x, y, text) { setHover({ si: si, i: i, x: x, y: y, text: text }); }
  function toggle(si, i, x, y, text) {
    setHover(function (prev) {
      return prev && prev.si === si && prev.i === i ? null : { si: si, i: i, x: x, y: y, text: text };
    });
  }
  function hotProps(si, i, x, y, text, color) {
    return {
      tabIndex: 0,
      role: 'img',
      'aria-label': text,
      style: { cursor: 'pointer', outlineOffset: '2px' },
      onMouseEnter: function () { show(si, i, x, y, text); },
      onMouseLeave: function () { setHover(null); },
      onFocus: function () { show(si, i, x, y, text); },
      onBlur: function () { setHover(null); },
      onClick: function () { toggle(si, i, x, y, text); },
    };
  }

  if (type === 'pie') {
    var vals = series[0].values;
    const total = vals.reduce((sum, value) => sum + Math.abs(value / magnitude), 0);
    if (!total) return errBox('chart 数据为空', '饼图需要非零数值');
    var cx = W / 2, cy = padT + innerH / 2, r = Math.min(W / 2 - 40, innerH / 2 - 6);
    var a = -Math.PI / 2;
    vals.forEach(function (v, i) {
      var frac = Math.abs(v / magnitude) / total;
      if (!frac) return;
      var a1 = a + frac * Math.PI * 2;
      var color = PALETTE[i % PALETTE.length];
      var mid = (a + a1) / 2;
      var tx = cx + Math.cos(mid) * r * 0.62;
      var ty = cy + Math.sin(mid) * r * 0.62;
      var text = tipText(labels[i] || '', '', v) + '  ' + Math.round(frac * 100) + '%';
      var common = Object.assign({
        key: 'pp' + i,
        fill: color,
        fillOpacity: isHot(0, i) ? 1 : (hover ? 0.55 : 1),
      }, hotProps(0, i, tx, ty, text, color));
      if (frac >= 1) kids.push(React.createElement('circle', Object.assign({ cx: cx, cy: cy, r: r }, common)));
      else kids.push(React.createElement('path', Object.assign({ d: arcPath(cx, cy, r, a, a1) }, common)));
      a = a1;
    });
    labels.slice(0,11).forEach(function (lb, i) {
      kids.push(React.createElement('text', {
        key: 'pl' + i, x: 8, y: padT + i * 18, fontSize: 13, fill: 'currentColor', dominantBaseline: 'middle',
      }, '■ ' + lb + '  ' + (vals[i] != null ? vals[i] : '')));
    });
  } else {
    for (var g = 0; g <= 3; g++) {
      var gy = padT + (innerH * g) / 3;
      kids.push(React.createElement('line', { key: 'gl' + g, x1: padL, y1: gy, x2: W - padR, y2: gy, stroke: 'rgba(127,127,127,.18)', strokeWidth: 1 }));
      kids.push(React.createElement('text', {
        key: 'gt' + g, x: padL - 8, y: gy, fontSize: 12, fill: 'currentColor', opacity: 0.5, textAnchor: 'end', dominantBaseline: 'middle',
      }, String(Number(((minV * (g / 3) + top * (1 - g / 3)) * magnitude).toPrecision(4)))));
    }
    kids.push(React.createElement('line',{key:'zero',x1:padL,y1:zero,x2:W-padR,y2:zero,stroke:'currentColor',opacity:0.35}));
    var band = innerW / labelCount;
    labels.forEach(function (lb, i) {
      if (labelCount > 12 && i % Math.ceil(labelCount / 12)) return;
      kids.push(React.createElement('text', {
        key: 'lx' + i, x: padL + band * (i + 0.5), y: padT + innerH + 16,
        fontSize: 12.5, fill: 'currentColor', opacity: hover && hover.i === i ? 1 : 0.62, textAnchor: 'middle',
      }, lb.slice(0,12)));
    });

    if (type === 'bar') {
      var groupW = Math.min(36, band * 0.68);
      var barW = groupW / series.length;
      series.forEach(function (s, si) {
        s.values.forEach(function (v, i) {
          var y = yOf(v);
          var h = Math.abs(y - zero);
          var x = padL + band * i + (band - groupW) / 2 + barW * si;
          var w = barW * 0.83;
          var text = tipText(labels[i] ?? String(i + 1), s.name, v);
          kids.push(React.createElement('rect', Object.assign({
            key: 'b' + si + '_' + i, x: x, y: Math.min(y, zero), width: w, height: h, rx: 2,
            fill: PALETTE[si % PALETTE.length],
            fillOpacity: hover ? (isHot(si, i) ? 1 : 0.5) : 0.9,
          }, hotProps(si, i, x + w / 2, y, text, PALETTE[si % PALETTE.length]))));
        });
      });
    } else {
      series.forEach(function (s, si) {
        var pts = s.values.map(function (v, i) {
          return (padL + band * (i + 0.5)) + ',' + yOf(v);
        }).join(' ');
        kids.push(React.createElement('polyline', { key: 'ln' + si, points: pts, fill: 'none', stroke: PALETTE[si % PALETTE.length], strokeWidth: 2 }));
        s.values.forEach(function (v, i) {
          var px = padL + band * (i + 0.5);
          var py = yOf(v);
          var text = tipText(labels[i] ?? String(i + 1), s.name, v);
          kids.push(React.createElement('circle', Object.assign({
            key: 'cp' + si + '_' + i, cx: px, cy: py, r: isHot(si, i) ? 4.5 : 3,
            fill: PALETTE[si % PALETTE.length],
          }, hotProps(si, i, px, py, text, PALETTE[si % PALETTE.length]))));
        });
      });
    }

    if (series.length > 1 || series[0].name) {
      var lx = padL;
      series.forEach(function (s, si) {
        kids.push(React.createElement('rect', { key: 'lg' + si, x: lx, y: 8, width: 9, height: 9, rx: 2, fill: PALETTE[si % PALETTE.length] }));
        kids.push(React.createElement('text', { key: 'lgt' + si, x: lx + 14, y: 17, fontSize: 12.5, fill: 'currentColor', opacity: 0.75 }, s.name || '系列 ' + (si + 1)));
        lx += 26 + String(s.name || '').length * 7;
      });
    }
  }

  if (hover) {
    const tooltip = hover.text.slice(0, 32);
    var tw = Math.min(W - 8, measurePx(tooltip, 13) + 18);
    var bx = Math.min(Math.max(hover.x - tw / 2, 4), W - tw - 4);
    var by = Math.max(hover.y - 34, 4);
    kids.push(React.createElement('g', { key: 'tip', 'aria-hidden': true }, [
      React.createElement('rect', { key: 'bg', x: bx, y: by, width: tw, height: 24, rx: 6, fill: 'rgba(28,32,40,.94)', stroke: 'rgba(255,255,255,.16)' }),
      React.createElement('text', {
        key: 'tx', x: bx + tw / 2, y: by + 12.5, fontSize: 13, fill: '#fff',
        textAnchor: 'middle', dominantBaseline: 'middle',
      }, tooltip),
    ]));
  }

  return React.createElement('div', { style: S.svgWrap }, head.concat([
    React.createElement('svg', {
      key: 'svg', viewBox: '0 0 ' + W + ' ' + H, width: '100%',
      style: { maxWidth: W + 'px', height: 'auto', display: 'block', color: 'inherit' },
      role: 'img', 'aria-label': title || '图表',
    }, kids),
    svgDownload(),
  ]));
}

// ---------- tree ----------
