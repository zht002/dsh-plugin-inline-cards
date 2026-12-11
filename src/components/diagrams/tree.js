import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS } from '../../core/security.js';
function parseTreeRows(text) {
  var rows = [];
  text.split('\n').forEach(function (raw) {
    if (!raw.replace(/\s/g, '')) return;
    var m = raw.match(/^([ \t]*)(.*)$/);
    var indent = m[1].replace(/\t/g, '  ').length;
    rows.push({ depth: Math.floor((indent + 1) / 2), label: m[2].trim() });
  });
  return rows;
}

export function TreeView(props) {
  var rows = parseTreeRows(props && typeof props.code === 'string' ? props.code : '');
  if (!rows.length) return errBox('tree 需要缩进文本', '每级 2 个空格');
  if (rows.length > LIMITS.treeRows) return errBox('tree 行数超限', rows.length + ' 行，上限 ' + LIMITS.treeRows);
  var last = rows.map(function (r, i) {
    for (var j = i + 1; j < rows.length; j++) {
      if (rows[j].depth < r.depth) return true;
      if (rows[j].depth === r.depth) return false;
    }
    return true;
  });
  var hasChild = rows.map(function (r, i) { return i + 1 < rows.length && rows[i + 1].depth > r.depth; });
  var colPair = React.useState({});
  var collapsed = colPair[0];
  var setCollapsed = colPair[1];

  function toggle(i) {
    setCollapsed(function (prev) {
      var next = Object.assign({}, prev);
      if (next[i]) delete next[i]; else next[i] = true;
      return next;
    });
  }

  function hidden(i) {
    var want = rows[i].depth - 1;
    for (var j = i - 1; j >= 0 && want >= 0; j--) {
      if (rows[j].depth === want) {
        if (collapsed[j]) return true;
        want--;
      }
    }
    return false;
  }

  var out = [];
  rows.forEach(function (r, i) {
    if (hidden(i)) return;
    var marks = {};
    var want = r.depth - 1;
    for (var j = i - 1; j >= 0 && want >= 0; j--) {
      if (rows[j].depth === want) { marks[want] = last[j]; want--; }
    }
    var prefix = '';
    for (var d = 0; d < r.depth; d++) prefix += marks[d] ? '   ' : '│  ';
    var bullet = r.depth === 0 ? '' : (last[i] ? '└─ ' : '├─ ');
    var isDir = hasChild[i];
    var open = !collapsed[i];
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
