import React from 'react';
import { isDate } from '../../core/security.js';
import { S } from '../../themes/tokens.js';

const h = React.createElement;
const missing = value => value === undefined || value === null || value === '' || Array.isArray(value) && value.length === 0;
export function fieldError(widget, value) {
  if (missing(value) || value === false && (widget.type === 'checkbox' || widget.type === 'switch')) return widget.required ? '请填写 ' + (widget.label ?? widget.id ?? '必填项') : '';
  if (widget.type === 'number' || widget.type === 'slider') {
    if (!Number.isFinite(value)) return '请输入有限数值';
    if (value < (widget.min ?? -Infinity) || value > (widget.max ?? Infinity)) return '数值超出范围';
  }
  if (widget.type === 'date' && (!isDate(value) ||
      value < (widget.min ?? '') || value > (widget.max ?? '\uffff'))) return '日期无效或超出范围';
  return '';
}
export function nativeField(widget, key, value, update, reset) {
  const label = widget.label ?? widget.id ?? key;
  const common = { key, 'aria-label':label, 'aria-required':widget.required === true, style:S.input,
    placeholder:widget.placeholder };
  switch (widget.type) {
    case 'button': return h('button',{key,type:'button',style:S.btn,onClick:reset},label);
    case 'checkbox': case 'switch':
      return h('input',{...common,style:undefined,type:'checkbox',role:widget.type === 'switch'?'switch':undefined,
        checked:value === true,onChange:event=>update(event.target.checked)});
    case 'select': case 'dropdown': {
      const options = widget.options ?? [];
      const scalar = option => option && typeof option === 'object' ? option.value ?? option.label : option;
      const selected = options.findIndex(option=>scalar(option) === value);
      return h('select',{...common,value:selected < 0 ? '' : String(selected),onChange:event=>{
        update(event.target.value === '' ? '' : scalar(options[Number(event.target.value)]));
      }}, h('option',{value:''},'请选择'),...options.map((option,i)=>h('option',{key:i,value:i},
        String(option && typeof option === 'object' ? option.label ?? option.value : option))));
    }
    case 'textarea': return h('textarea',{...common,rows:3,maxLength:4096,value:value ?? '',onChange:event=>update(event.target.value)});
    default: return h('input',{...common,type:widget.type,value:value ?? '',min:widget.min,max:widget.max,step:widget.step ?? 'any',
      onChange:event=>update(widget.type === 'number' && event.target.value !== '' ? event.target.valueAsNumber : event.target.value)});
  }
}
