import React from 'react';
import { S } from '../../themes/tokens.js';
import { LIMITS } from '../../core/security.js';
import { errBox } from '../../core/error.js';
function parseTabs(text) {
  var tabs = [];
  var cur = null;
  var lead = [];
  text.split('\n', LIMITS.textRows + 1).forEach(function (raw) {
    var m = raw.match(/^\s*==\s*(.+?)\s*$/);
    if (m) { cur = { title: m[1], lines: [] }; tabs.push(cur); return; }
    if (cur) cur.lines.push(raw);
    // 第一个 == 之前的导语以前被整段丢弃，这里并进第一页。
    else lead.push(raw);
  });
  if (lead.some(function (line) { return line.trim(); }) && tabs.length) tabs[0].lines = lead.concat(tabs[0].lines);
  return tabs.length ? tabs : null;
}

export function renderLines(text) {
  var raw = String(text || '').split('\n',LIMITS.textRows + 1);
  if (raw.length > LIMITS.textRows) return [errBox('文本行数超限','最多 600 行')];
  var out = [];
  raw.forEach(function (line, i) {
    var trimmed = line.replace(/\s+$/, '');
    if (!trimmed.trim()) { out.push(React.createElement('div', { key: 'sp' + i, style: { height: '0.45em' } })); return; }
    var m = trimmed.match(/^(\s*)[-*•·]\s+(.*)$/);
    if (m) {
      var depth = Math.min(12,Math.floor(m[1].replace(/\t/g, '  ').length / 2));
      out.push(React.createElement('div', { key: 'li' + i, style: { display: 'flex', gap: '0.55em', alignItems: 'baseline', paddingLeft: (depth * 1.1) + 'em' } }, [
        React.createElement('span', { key: 'd', style: { opacity: 0.5, flex: 'none' } }, '•'),
        React.createElement('span', { key: 't', style: { whiteSpace: 'pre-wrap', flex: '1' } }, m[2]),
      ]));
      return;
    }
    out.push(React.createElement('div', { key: 'ln' + i, style: { whiteSpace: 'pre-wrap' } }, trimmed));
  });
  return out;
}

export function TabsView(props) {
  const idxPair = React.useState(0);
  var tabs = parseTabs(props && typeof props.code === 'string' ? props.code : '');
  if (!tabs) return errBox('tabs 需要分段', '每段用 == 标题 开头');
  if (tabs.length > 40) return errBox('标签数超限','最多 40 个标签');
  var idx = Math.min(idxPair[0], tabs.length - 1);
  var setIdx = idxPair[1];

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); setIdx((idx + 1) % tabs.length); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setIdx((idx - 1 + tabs.length) % tabs.length); }
    else if (e.key === 'Home') { e.preventDefault(); setIdx(0); }
    else if (e.key === 'End') { e.preventDefault(); setIdx(tabs.length - 1); }
  }

  return React.createElement('div', { style: S.wrap }, [
    React.createElement('div', { key: 'h', style: S.tabsHead, role: 'tablist', onKeyDown: onKeyDown }, tabs.map(function (t, i) {
      return React.createElement('button', {
        key: 't' + i,
        type: 'button',
        role: 'tab',
        'aria-selected': i === idx,
        tabIndex: i === idx ? 0 : -1,
        style: i === idx ? S.tabOn : S.tabOff,
        onClick: function () { setIdx(i); },
      }, t.title);
    })),
    React.createElement('div', {
      key: 'b',
      role: 'tabpanel',
      'aria-label': tabs[idx].title,
      tabIndex: 0,
      style: { fontSize: '1em', lineHeight: '1.7' },
    }, renderLines(tabs[idx].lines.join('\n').trim())),
  ]);
}

// ---------- timeline ----------

function parseTimeline(text) {
  var items = [];
  text.split('\n').forEach(function (raw) {
    var line = raw.trim();
    if (!line) return;
    var parts = line.split('|').map(function (s) { return s.trim(); });
    if (parts.length >= 3) items.push({ time: parts[0], title: parts[1], status: parts[2] });
    else if (parts.length === 2) items.push({ time: parts[0], title: parts[1], status: '' });
    else items.push({ time: '', title: parts[0], status: '' });
  });
  return items;
}

export function Timeline(props) {
  var items = parseTimeline(props && typeof props.code === 'string' ? props.code : '');
  if (items.length > 300) return errBox('timeline 行数超限','最多 300 行');
  if (!items.length) return errBox('timeline 为空', '每行：时间 | 标题 | 状态');
  function dot(status) {
    var s = String(status || '').toLowerCase();
    if (s === 'ok' || s === 'done' || s === 'pass') return 'rgba(62,207,142,.95)';
    if (s === 'warn' || s === 'wip' || s === 'warning') return 'rgba(201,134,26,.95)';
    if (s === 'err' || s === 'fail' || s === 'error') return 'rgba(214,83,79,.95)';
    return 'rgba(76,141,255,.95)';
  }
  return React.createElement('div', { style: S.tl }, items.map(function (it, i) {
    return React.createElement('div', { key: 'i' + i, style: S.tlItem }, [
      React.createElement('span', { key: 'd', style: Object.assign({}, S.tlDot, { background: dot(it.status) }) }),
      React.createElement('div', { key: 'h', style: { display: 'flex', gap: '8px', alignItems: 'baseline', flexWrap: 'wrap' } }, [
        it.time ? React.createElement('span', { key: 't', style: { fontSize: '0.86em', opacity: 0.6, fontVariantNumeric: 'tabular-nums' } }, it.time) : null,
        React.createElement('span', { key: 'ti', style: { fontWeight: 600, fontSize: '1em' } }, it.title),
        it.status ? React.createElement('span', { key: 's', style: { fontSize: '0.8em', opacity: 0.65, border: '1px solid rgba(127,127,127,.4)', borderRadius: '999px', padding: '0 6px' } }, it.status) : null,
      ]),
    ]);
  }));
}

// ---------- callout ----------

var CALLOUT = {
  note: { c: 'rgba(76,141,255,.95)', bg: 'rgba(76,141,255,.08)', label: '注意' },
  tip: { c: 'rgba(62,207,142,.95)', bg: 'rgba(62,207,142,.08)', label: '提示' },
  warn: { c: 'rgba(201,134,26,.95)', bg: 'rgba(201,134,26,.10)', label: '警告' },
  danger: { c: 'rgba(214,83,79,.95)', bg: 'rgba(214,83,79,.10)', label: '危险' },
  quote: { c: 'rgba(127,127,127,.8)', bg: 'rgba(127,127,127,.07)', label: '引用' },
};

export function Callout(props) {
  var code = props && typeof props.code === 'string' ? props.code : '';
  var lines = code.split('\n');
  var first = (lines[0] || '').trim();
  var m = first.match(/^(note|tip|warn|danger|quote)\s*[:：]?\s*(.*)$/i);
  var kind = m ? m[1].toLowerCase() : 'note';
  var title = m ? m[2].trim() : '';
  var bodyLines = m ? lines.slice(1) : lines;
  if (m && !title && bodyLines.length && !bodyLines[0].trim()) bodyLines = bodyLines.slice(1);
  var conf = CALLOUT[kind] || CALLOUT.note;
  return React.createElement('div', { style: Object.assign({}, S.callout, { borderLeftColor: conf.c, background: conf.bg }) }, [
    React.createElement('div', { key: 'h', style: Object.assign({}, S.calloutTitle, { color: conf.c }) }, title || conf.label),
    React.createElement('div', { key: 'b', style: { lineHeight: '1.7' } }, renderLines(bodyLines.join('\n').trim())),
  ]);
}

// ---------- layer ----------
