import { nativeField, fieldError } from './fields.js';
import { themeStyle } from '../../themes/theme.js';
import React from 'react';
import { S } from '../../themes/tokens.js';
import { errBox } from '../../core/error.js';
import { LIMITS } from '../../core/security.js';
import { validateCard, additionalFields } from '../../core/validator.js';
import { fieldKey, filterState, stateFields } from '../../core/state.js';
import { parseCard } from '../../core/parser.js';
import { numOf,fmtNum,evalExpr } from '../../utils/math.js';
import { renderLines } from '../display/text.js';
import { loadCard,saveCard,clearCard } from '../../core/storage.js';
function normalise(data) {
  if (Array.isArray(data.steps) && data.steps.length > 0) return data.steps;
  return [{ title: data.title, text: data.text, widgets: data.widgets || [] }];
}

function optionValue(o) {
  if (typeof o === 'string') return o;
  if (o && o.value != null) return o.value;
  return o && o.label != null ? o.label : String(o);
}

function optionLabel(o) {
  if (typeof o === 'string') return o;
  if (o && o.label != null) return o.label;
  return String(o && o.value != null ? o.value : o);
}
function renderWidget(w, key, values, setValue, reset, bindings) {
  var id = w.id || key;
  var value = values[id];
  var multi = w.type === 'multi';
  var body = [];
  if (additionalFields.includes(w.type)) {
    body.push(nativeField(w, key, value, v=>setValue(id,v),reset));
  } else if (w.type === 'radio' || multi) {
    var opts = Array.isArray(w.options) ? w.options : [];
    var chosen = multi ? (Array.isArray(value) ? value : []) : value;
    body.push(React.createElement('div', { key: 'row', style: S.row, role: multi ? 'group' : 'radiogroup' }, opts.map(function (o, i) {
      var v = optionValue(o);
      var active = multi ? chosen.indexOf(v) >= 0 : chosen === v;
      return React.createElement('button', {
        key: 'o' + i, type: 'button', style: active ? S.chipOn : S.chip,
        role: multi ? undefined : 'radio',
        'aria-checked': multi ? undefined : active,
        'aria-pressed': multi ? active : undefined,
        onClick: function () {
          if (!multi) { setValue(id, v); return; }
          var next = chosen.slice();
          var at = next.indexOf(v);
          if (at >= 0) next.splice(at, 1); else next.push(v);
          setValue(id, next);
        },
      }, optionLabel(o));
    })));
  } else if (w.type === 'slider') {
    var min = typeof w.min === 'number' ? w.min : 0;
    var max = typeof w.max === 'number' ? w.max : 100;
    var step = typeof w.step === 'number' ? w.step : 1;
    var cur = typeof value === 'number' ? value : (typeof w.value === 'number' ? w.value : min);
    body.push(React.createElement('div', { key: 'sl', style: { display: 'flex', gap: '10px', alignItems: 'center' } }, [
      React.createElement('input', {
        key: 'r', type: 'range', min: min, max: max, step: step, value: cur, 'aria-label': w.label || id, 'aria-valuetext': String(cur),
        style: { flex: '1', accentColor: 'rgba(76,141,255,.9)' },
        onChange: function (e) { setValue(id, Number(e.target.value)); },
      }),
      React.createElement('span', { key: 'v', style: { minWidth: '3.2em', textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }, String(cur)),
    ]));
  } else if (w.type === 'text') {
    body.push(React.createElement(w.multiline && w.inputType !== 'password' ? 'textarea' : 'input', {
      key: 't', 'aria-label': w.label || id, maxLength: 4096, type: w.inputType === 'password' ? 'password' : w.multiline ? undefined : 'text', rows: w.multiline ? 3 : undefined,
      value: typeof value === 'string' ? value : '', placeholder: w.placeholder || '',
      style: w.multiline ? Object.assign({}, S.input, { resize: 'vertical' }) : S.input,
      onChange: function (e) { setValue(id, e.target.value); },
    }));
  } else if (w.type === 'metric') {
    var mv = evalExpr(w.value, bindings, 0);
    body.push(React.createElement('div', { key: 'mv', style: S.metricRow }, [
      React.createElement('span', { key: 'n', style: S.metricNum }, fmtNum(mv, w.digits)),
      w.unit ? React.createElement('span', { key: 'u', style: S.metricUnit }, w.unit) : null,
    ]));
  } else if (w.type === 'progress') {
    var pv = numOf(evalExpr(w.value, bindings, 0));
    var pmax = typeof w.max === 'number' ? w.max : 100;
    var pct = pmax > 0 && Number.isFinite(pv) ? Math.max(0, Math.min(100, (pv / pmax) * 100)) : 0;
    body.push(React.createElement('div', { key: 'pb', style: S.progressTrack }, [
      React.createElement('div', { key: 'fill', style: Object.assign({}, S.progressFill, { width: pct + '%' }) }),
    ]));
    body.push(React.createElement('div', { key: 'pl', style: S.progressLabel }, fmtNum(pv, 0) + ' / ' + fmtNum(pmax, 0)));
  } else if (w.type === 'badge') {
    var bv = w.text !== undefined ? evalExpr(w.text, bindings, 0) : evalExpr(w.value, bindings, 0);
    body.push(React.createElement('span', { key: 'bg', style: S.badgeChip }, String(bv === undefined || bv === null ? '' : bv)));
  } else {
    body.push(React.createElement('div', { key: 'u', style: S.hint }, '未知控件类型: ' + String(w.type)));
  }

  var labelId = 'ic-lb-' + key;
  return React.createElement('div', { key: key, style: S.widget }, [
    React.createElement('div', { key: 'lb', id: labelId, style: S.label }, w.label || id),
  ].concat(body));
}
function summaryRows(data, values) {
  var labels = Object.create(null);
  normalise(data).forEach(function (st, stepIndex) {
    st.widgets.forEach(function (w, index) { const key=fieldKey(w,index,stepIndex); labels[key]=w.label || key; });
  });
  var rows = [];
  Object.keys(values).forEach(function (k) {
    var v = values[k];
    if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) return;
    rows.push({ label: labels[k] || k, value: Array.isArray(v) ? v.join(' / ') : String(v) });
  });
  return rows;
}
export function InlineCard(props) {
  var code = props && typeof props.code === 'string' ? props.code : '';
  let data, error;
  try { data = validateCard(parseCard(code)); } catch (cause) { error = cause.message; }
  const steps = data ? normalise(data) : [{ widgets: [] }];
  const fields = stateFields(steps);
  const identity = props?.identity;
  const initial = () => loadCard(identity, code, fields) ?? { values: {}, step: 0, done: false };
  const [stepIndex, setStep] = React.useState(() => initial().step);
  const [values, setValues] = React.useState(() => initial().values);
  const [done, setDone] = React.useState(() => initial().done);
  const [validation, setValidation] = React.useState('');
  if (error) return errBox(error, '');
  var idx = Math.min(Math.max(stepIndex, 0), steps.length - 1);
  var step = steps[idx] || {};
  var widgets = Array.isArray(step.widgets) ? step.widgets : [];
  var defaults = Object.create(null);
  steps.forEach(function (st,stepIndex) {
    st.widgets.forEach(function (w,index) {
      const key=fieldKey(w,index,stepIndex);
      if (fields.sensitive.has(key)) return;
      if (w.type === 'radio' || w.type === 'multi') return;
      if (w.value !== undefined && typeof w.value !== 'object') defaults[key] = w.value;
      else if (w.type === 'slider') defaults[key] = w.min ?? 0;
    });
  });
  var view = Object.assign(Object.create(null), defaults, values);
  const bindings = Object.fromEntries(Object.entries(view).filter(([key])=>!fields.sensitive.has(key)));

  function persist(v, s, d) { saveCard(identity, code, v, s, d, fields); }
  function setValue(id, v) {
    setValidation('');
    var next = Object.assign({}, values);
    next[id] = v;
    setValues(next);
    persist(next, idx, done);
  }

  function reset() { clearCard(identity, code); setValues({}); setStep(0); setDone(false); setValidation(''); }
  function proceed() {
    if (idx === steps.length - 1 && done) { setDone(false); persist(values,idx,false); return; }
    const problem = widgets.map((widget,index)=>fieldError(widget,view[fieldKey(widget,index,idx)])).find(Boolean);
    if (problem) { setValidation(problem); return; }
    setValidation('');
    if (idx < steps.length - 1) { setStep(idx + 1); persist(values,idx + 1,done); }
    else { setDone(true); persist(values,idx,true); }
  }

  var head = [];
  if (data.title) head.push(React.createElement('div', { key: 'ti', style: S.title }, data.title));
  if (data.subtitle) head.push(React.createElement('div', { key: 'su', style: S.subtitle }, data.subtitle));
  if (steps.length > 1) head.push(React.createElement('div', { key: 'pr', style: S.subtitle }, '第 ' + (idx + 1) + ' / ' + steps.length + ' 步'));

  var body = [];
  if (step.title) body.push(React.createElement('div', { key: 'st', style: S.stepTitle }, step.title));
  if (step.text) body.push(React.createElement('div', { key: 'sx', style: S.text }, renderLines(step.text)));
  widgets.forEach(function (w, i) { body.push(renderWidget(w, fieldKey(w,i,idx), view, setValue, reset, bindings)); });

  var foot = [];
  if (idx > 0) foot.push(React.createElement('button', { key: 'pv', type: 'button', style: S.btn, onClick: function () { setValidation(''); setStep(idx - 1); persist(values, idx - 1, done); } }, '上一步'));
  if (idx < steps.length - 1) foot.push(React.createElement('button', { key: 'nx', type: 'button', style: S.btnMain, onClick: proceed }, '下一步'));
  else foot.push(React.createElement('button', { key: 'dn', type: 'button', style: S.btnMain, onClick: proceed }, done ? '收起结果' : '完成'));
  foot.push(React.createElement('button', {
    key: 'rs', type: 'button', style: S.btn,
    onClick: reset,
  }, '重置'));
  foot.push(React.createElement('span', { key: 'hi', style: S.hint }, done ? '结果只在本页，不回传' : '选择只存在本页'));

  var tail = validation ? [React.createElement('p',{ key:'validation', role:'alert',style:{color:'var(--ic-error)'} },validation)] : [];
  if (done) {
    var rows = summaryRows(data, filterState(view, fields));
    tail.push(React.createElement('div', { key: 'sum', style: S.sumBox },
      rows.length === 0
        ? React.createElement('div', { style: { opacity: 0.6 } }, '还没有选择')
        : rows.map(function (r, i) {
            return React.createElement('div', { key: 'r' + i, style: S.sumRow },
              React.createElement('span', { style: { opacity: 0.65 } }, r.label + '：'),
              React.createElement('span', { style: { fontWeight: 600 } }, r.value));
          })));
  }
  return React.createElement('div', { style: {...S.wrap,...themeStyle(data.theme)} }, head.concat(body, [React.createElement('div', { key: 'ft', style: S.foot }, foot)], tail));
}
