import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS } from '../../core/security.js';
import { parseJsonObject, expandAliases } from '../../core/parser.js';
export function DataTable(props) {
  var spec = expandAliases(parseJsonObject(props && typeof props.code === 'string' ? props.code : ''));
  if (!spec) return errBox('data 需要 JSON', '{"columns":["名称","值"],"rows":[["a",1]],"align":["left","right"]}');
  var columns = Array.isArray(spec.columns) ? spec.columns.map(String) : [];
  var rows = Array.isArray(spec.rows) ? spec.rows : [];
  if (!columns.length || !rows.length) return errBox('data 数据为空', '需要非空 columns 与 rows');
  if (rows.length > LIMITS.tableRows) return errBox('data 行数超限', rows.length + ' 行，上限 ' + LIMITS.tableRows);
  var align = Array.isArray(spec.align) ? spec.align : [];
  var cellStyle = function (i, head) {
    var a = align[i];
    return Object.assign({}, head ? S.th : S.td, a === 'right' ? { textAlign: 'right' } : a === 'center' ? { textAlign: 'center' } : null);
  };
  var head = React.createElement('thead', { key: 'h' }, [
    React.createElement('tr', { key: 'r' }, columns.map(function (c, i) {
      return React.createElement('th', { key: 'c' + i, style: cellStyle(i, true) }, c);
    })),
  ]);
  var body = React.createElement('tbody', { key: 'b' }, rows.map(function (r, ri) {
    return React.createElement('tr', { key: 'r' + ri }, columns.map(function (c, ci) {
      var v = Array.isArray(r) ? r[ci] : (r && r[c]);
      return React.createElement('td', { key: 'd' + ci, style: cellStyle(ci, false) }, v === undefined || v === null ? '' : String(v));
    }));
  }));
  var head_ = [];
  if (spec.title) head_.push(React.createElement('div', { key: 't', style: { fontSize: '0.95em', opacity: 0.72, marginBottom: '7px' } }, spec.title));
  return React.createElement('div', { style: S.svgWrap }, head_.concat([
    React.createElement('table', { key: 'tb', style: S.table }, [head, body]),
  ]));
}
