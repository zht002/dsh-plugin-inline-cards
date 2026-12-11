import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS } from '../../core/security.js';
function parseTreeRows(text) {
  const rows = [];
  for (const source of text.split('\n')) {
    const raw = source.trimEnd();
    if (!raw.trim()) continue;
    const indent = raw.match(/^[ \t]*/)[0].replace(/\t/g,'  ').length;
    rows.push({depth:Math.min(24,Math.floor((indent+1)/2)),label:raw.trimStart()});
    if (rows.length > LIMITS.treeRows) break;
  }
  return rows;
}

export function TreeView(props) {
  const [collapsed,setCollapsed] = React.useState({});
  const rows = parseTreeRows(props && typeof props.code === 'string' ? props.code : '');
  if (!rows.length) return errBox('tree 需要缩进文本', '每级 2 个空格');
  if (rows.length > LIMITS.treeRows) return errBox('tree 行数超限', rows.length + ' 行，上限 ' + LIMITS.treeRows);
  const last = [];
  const next = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    while (next.length && rows[next.at(-1)].depth > rows[i].depth) next.pop();
    last[i] = !next.length || rows[next.at(-1)].depth < rows[i].depth;
    next.push(i);
  }
  const ancestors = [];

  function toggle(i) {
    setCollapsed(function (prev) {
      var next = Object.assign({}, prev);
      if (next[i]) delete next[i]; else next[i] = true;
      return next;
    });
  }

  const out = [];
  rows.forEach(function (r, i) {
    while (ancestors.length && rows[ancestors.at(-1)].depth >= r.depth) ancestors.pop();
    const hidden = ancestors.some(index=>collapsed[index]);
    const marks = new Set(ancestors.filter(index=>last[index]).map(index=>rows[index].depth));
    ancestors.push(i);
    if (hidden) return;
    let prefix = '';
    for (let d = 0; d < r.depth; d++) prefix += marks.has(d) ? '   ' : '│  ';
    const bullet = r.depth === 0 ? '' : (last[i] ? '└─ ' : '├─ ');
    const isDir = i + 1 < rows.length && rows[i + 1].depth > r.depth;
    const open = !collapsed[i];
    out.push(React.createElement('div', {
      key: 'r' + i,
      style: S.treeRow,
      role: 'treeitem',
      tabIndex: 0,
      'aria-level': r.depth + 1,
      'aria-expanded': isDir ? open : undefined,
      onClick: isDir ? function () { toggle(i); } : undefined,
      onKeyDown: function (e) {
        if (!isDir) return;
        var k = e.key;
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') { e.preventDefault(); toggle(i); }
        else if (k === 'ArrowRight' && !open) { e.preventDefault(); toggle(i); }
        else if (k === 'ArrowLeft' && open) { e.preventDefault(); toggle(i); }
      },
    }, [
      React.createElement('span', { key: 'p', style: { opacity: 0.45 } }, prefix + bullet),
      isDir ? React.createElement('span', { key: 'c', style: { opacity: 0.55, width: '1.1em' } }, open ? '▾' : '▸') : null,
      React.createElement('span', { key: 'l' }, r.label),
    ]));
  });

  return React.createElement('div', { style: S.treeBox, role: 'tree', 'aria-label': '结构树' }, out);
}

// ---------- tabs ----------
