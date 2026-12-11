import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS, isRecord } from '../../core/security.js';
import { parseJsonObject, expandAliases } from '../../core/parser.js';
const h = React.createElement;
const cell = value => value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);

export function DataTable(props) {
  var spec = expandAliases(parseJsonObject(props && typeof props.code === 'string' ? props.code : ''));
  if (!isRecord(spec)) return errBox('data 需要 JSON', '{"columns":["名称","值"],"rows":[["a",1]],"align":["left","right"]}');
  var columns = Array.isArray(spec.columns) ? spec.columns.map(cell) : [];
  var rows = Array.isArray(spec.rows) ? spec.rows : [];
  if (!columns.length || !rows.length) return errBox('data 数据为空', '需要非空 columns 与 rows');
  if (rows.length > LIMITS.tableRows) return errBox('data 行数超限', rows.length + ' 行，上限 ' + LIMITS.tableRows);
  if (columns.length > 40 || rows.length * columns.length > LIMITS.tableCells) return errBox('data 单元格超限','最多 40 列、8000 格');
  if (spec.filter === true) return h(Filterable,{spec,columns,rows});
  return table(spec,columns,rows);
}

function Filterable({spec,columns,rows}) {
  const [query,setQuery]=React.useState('');
  const needle=query.trim().toLowerCase();
  const filtered=needle ? rows.filter(row=>columns.some((column,i)=>cell(readCell(row,column,i)).toLowerCase().includes(needle))) : rows;
  return h('div',null,h('input',{type:'search',maxLength:80,'aria-label':'筛选表格',value:query,onChange:event=>setQuery(event.currentTarget.value)}),
    filtered.length ? table(spec,columns,filtered) : h('p',null,'没有匹配行'));
}
function readCell(row,column,index) {
  return Array.isArray(row) ? row[index] : isRecord(row) && Object.hasOwn(row,column) ? row[column] : undefined;
}
function table(spec,columns,rows) {
  var align = Array.isArray(spec.align) ? spec.align : [];
  var cellStyle = function (i, head) {
    var a = align[i];
    return Object.assign({}, head ? S.th : S.td, a === 'right' ? { textAlign: 'right' } : a === 'center' ? { textAlign: 'center' } : null);
  };
  var head = React.createElement('thead', { key: 'h' }, [
    React.createElement('tr', { key: 'r' }, columns.map(function (c, i) {
      return React.createElement('th', { key: 'c' + i, scope: 'col', style: cellStyle(i, true) }, c);
    })),
  ]);
  var body = React.createElement('tbody', { key: 'b' }, rows.map(function (r, ri) {
    return React.createElement('tr', { key: 'r' + ri }, columns.map(function (c, ci) {
      var v = readCell(r,c,ci);
      return React.createElement('td', { key: 'd' + ci, style: cellStyle(ci, false) }, cell(v));
    }));
  }));
  var head_ = [];
  if (typeof spec.title === 'string' && spec.title) head_.push(React.createElement('div', { key: 't', style: { fontSize: '0.95em', opacity: 0.72, marginBottom: '7px' } }, spec.title));
  return React.createElement('div', { style: S.svgWrap }, head_.concat([
    React.createElement('table', { key: 'tb', style: S.table, 'aria-label': typeof spec.title === 'string' && spec.title ? spec.title : undefined }, [head, body]),
  ]));
}
