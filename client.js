window.__ModuleLoader__.load({
  id: 'dsh-plugin-inline-cards',
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;
    var React = require('react');
    var inject = ['slots'];

    var S = {
      wrap: { border: '1px solid rgba(127,127,127,.35)', borderRadius: '10px', padding: '13px 14px', margin: '10px 0', fontSize: 'inherit', lineHeight: '1.6' },
      title: { fontWeight: 600, fontSize: '1.02em' },
      subtitle: { opacity: 0.65, fontSize: '0.92em', marginTop: '2px' },
      stepTitle: { fontWeight: 600, marginTop: '10px' },
      text: { opacity: 0.82, marginTop: '4px', whiteSpace: 'pre-wrap', fontSize: '1em' },
      widget: { marginTop: '10px' },
      label: { opacity: 0.7, fontSize: '0.92em', marginBottom: '5px' },
      row: { display: 'flex', flexWrap: 'wrap', gap: '6px' },
      chip: { font: 'inherit', fontSize: '0.95em', padding: '5px 11px', borderRadius: '999px', border: '1px solid rgba(127,127,127,.45)', background: 'transparent', color: 'inherit', cursor: 'pointer' },
      chipOn: { font: 'inherit', fontSize: '0.95em', padding: '5px 11px', borderRadius: '999px', border: '1px solid rgba(76,141,255,.9)', background: 'rgba(76,141,255,.16)', color: 'inherit', cursor: 'pointer' },
      input: { font: 'inherit', fontSize: '0.95em', width: '100%', padding: '6px 9px', borderRadius: '8px', border: '1px solid rgba(127,127,127,.45)', background: 'transparent', color: 'inherit' },
      foot: { display: 'flex', gap: '8px', alignItems: 'center', marginTop: '13px', paddingTop: '10px', borderTop: '1px solid rgba(127,127,127,.22)' },
      btn: { font: 'inherit', fontSize: '0.95em', padding: '5px 12px', borderRadius: '8px', border: '1px solid rgba(127,127,127,.45)', background: 'transparent', color: 'inherit', cursor: 'pointer' },
      btnMain: { font: 'inherit', fontSize: '0.95em', padding: '5px 12px', borderRadius: '8px', border: '1px solid rgba(76,141,255,.9)', background: 'rgba(76,141,255,.16)', color: 'inherit', cursor: 'pointer' },
      hint: { opacity: 0.6, fontSize: '0.85em', marginLeft: 'auto' },
      err: { border: '1px solid rgba(220,80,80,.6)', borderRadius: '8px', padding: '10px 12px', fontSize: '0.95em', whiteSpace: 'pre-wrap', lineHeight: '1.6' },
      sumBox: { marginTop: '10px', padding: '9px 11px', borderRadius: '8px', border: '1px solid rgba(127,127,127,.28)', fontSize: '0.95em', lineHeight: '1.75' },
      sumRow: { display: 'flex', gap: '6px' },
      metricRow: { display: 'flex', alignItems: 'baseline', gap: '4px' },
      metricNum: { fontSize: '1.7em', fontWeight: 600, fontVariantNumeric: 'tabular-nums', lineHeight: '1.15' },
      metricUnit: { opacity: 0.7, fontSize: '0.9em' },
      progressTrack: { height: '6px', borderRadius: '999px', background: 'rgba(127,127,127,.22)', overflow: 'hidden', marginTop: '4px' },
      progressFill: { height: '100%', borderRadius: '999px', background: 'rgba(76,141,255,.85)', transition: 'width .18s' },
      progressLabel: { fontSize: '0.85em', opacity: 0.6, marginTop: '3px', fontVariantNumeric: 'tabular-nums' },
      table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.95em' },
      th: { textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid rgba(127,127,127,.35)', fontWeight: 600, whiteSpace: 'nowrap' },
      td: { padding: '6px 8px', borderBottom: '1px solid rgba(127,127,127,.14)', fontVariantNumeric: 'tabular-nums' },
      badgeChip: { display: 'inline-block', fontSize: '0.85em', padding: '1px 8px', borderRadius: '999px', border: '1px solid rgba(76,141,255,.5)', background: 'rgba(76,141,255,.12)' },
      svgWrap: { border: '1px solid rgba(127,127,127,.3)', borderRadius: '10px', padding: '10px 12px 4px', margin: '10px 0', overflowX: 'auto' },
      callout: { margin: '10px 0', borderRadius: '9px', padding: '11px 13px', borderLeft: '3px solid', fontSize: 'inherit', lineHeight: '1.65' },
      calloutTitle: { fontWeight: 600, marginBottom: '5px', fontSize: '1em' },
      treeBox: { border: '1px solid rgba(127,127,127,.3)', borderRadius: '10px', padding: '11px 13px', margin: '10px 0', fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '0.95em', lineHeight: '1.8' },
      treeRow: { display: 'flex', gap: '2px', alignItems: 'center', whiteSpace: 'pre' },
      tabsHead: { display: 'flex', gap: '4px', borderBottom: '1px solid rgba(127,127,127,.28)', marginBottom: '11px', flexWrap: 'wrap' },
      tabOn: { font: 'inherit', fontSize: '0.95em', padding: '6px 11px', border: 'none', borderBottom: '2px solid rgba(76,141,255,.9)', background: 'transparent', color: 'inherit', cursor: 'pointer', fontWeight: 600 },
      tabOff: { font: 'inherit', fontSize: '0.95em', padding: '6px 11px', border: 'none', borderBottom: '2px solid transparent', background: 'transparent', color: 'inherit', cursor: 'pointer', opacity: 0.65 },
      tl: { margin: '10px 0', borderLeft: '2px solid rgba(127,127,127,.28)', paddingLeft: '14px' },
      tlItem: { position: 'relative', paddingBottom: '12px' },
      tlDot: { position: 'absolute', left: '-21px', top: '4px', width: '9px', height: '9px', borderRadius: '50%' },
    };

    function errBox(head, body) {
      return React.createElement('div', { style: S.err }, [
        React.createElement('div', { key: 'h', style: { fontWeight: 600, marginBottom: '4px' } }, head),
        React.createElement('div', { key: 'b', style: { opacity: 0.75 } }, body),
      ]);
    }

    function parseJsonObject(code) {
      try {
        var d = JSON.parse(code);
        if (d && typeof d === 'object') return d;
      } catch (e) {}
      return null;
    }

    var ALIAS = { t: 'type', l: 'label', i: 'id', o: 'options', u: 'unit', d: 'digits', b: 'bind', p: 'placeholder', m: 'max', n: 'min', s: 'step', v: 'value', c: 'columns', r: 'rows' };

    function expandAliases(obj) {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
      var out = {};
      Object.keys(obj).forEach(function (k) { out[ALIAS[k] || k] = obj[k]; });
      return out;
    }

    function parseCard(code) {
      try {
        var data = JSON.parse(code);
        if (data && typeof data === 'object' && !Array.isArray(data)) return data;
      } catch (e) {}
      return null;
    }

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

    function numOf(v) {
      var n = typeof v === 'number' ? v : Number(v);
      return Number.isFinite(n) ? n : NaN;
    }

    function fmtNum(v, digits) {
      if (typeof v === 'boolean') return v ? 'true' : 'false';
      if (typeof v === 'string') return v;
      var n = numOf(v);
      if (!Number.isFinite(n)) return typeof v === 'string' ? v : '—';
      var d = typeof digits === 'number' ? Math.max(0, Math.min(6, digits)) : 0;
      return d === 0 ? String(Math.round(n)) : n.toFixed(d);
    }

    function evalExpr(v, values, depth) {
      var d = depth || 0;
      if (d > 12) return '—';
      if (v === null || typeof v !== 'object') return v;
      if (Array.isArray(v)) return v.map(function (x) { return evalExpr(x, values, d + 1); });
      if (Object.prototype.hasOwnProperty.call(v, 'ref')) return (values || {})[v.ref];
      var raw = Array.isArray(v.args) ? v.args : [];
      var a = raw.map(function (x) { return evalExpr(x, values, d + 1); });
      var n0 = numOf(a[0]), n1 = numOf(a[1]);
      switch (v.op) {
        case 'add': return a.reduce(function (x, y) { return numOf(x) + numOf(y); });
        case 'sub': return n0 - n1;
        case 'mul': return a.reduce(function (x, y) { return numOf(x) * numOf(y); });
        case 'div': return n1 === 0 ? '不能除以零' : n0 / n1;
        case 'mod': return n1 === 0 ? '不能除以零' : n0 % n1;
        case 'min': return Math.min.apply(null, a.map(numOf));
        case 'max': return Math.max.apply(null, a.map(numOf));
        case 'round': return typeof a[1] === 'number' ? Number(n0.toFixed(a[1])) : Math.round(n0);
        case 'abs': return Math.abs(n0);
        case 'eq': return a[0] === a[1];
        case 'ne': return a[0] !== a[1];
        case 'lt': return n0 < n1;
        case 'lte': return n0 <= n1;
        case 'gt': return n0 > n1;
        case 'gte': return n0 >= n1;
        case 'and': for (var i = 0; i < a.length; i++) if (!a[i]) return false; return true;
        case 'or': for (var j = 0; j < a.length; j++) if (a[j]) return true; return false;
        case 'not': return !a[0];
        case 'if': return a[0] ? a[1] : a[2];
        default: return '未知运算: ' + String(v.op);
      }
    }

    function renderWidget(w, key, values, setValue) {
      var id = w.id || key;
      var value = values[id];
      var multi = w.type === 'multi';
      var body = [];
      if (w.type === 'radio' || multi) {
        var opts = Array.isArray(w.options) ? w.options : [];
        var chosen = multi ? (Array.isArray(value) ? value : []) : value;
        body.push(React.createElement('div', { key: 'row', style: S.row }, opts.map(function (o, i) {
          var v = optionValue(o);
          var active = multi ? chosen.indexOf(v) >= 0 : chosen === v;
          return React.createElement('button', {
            key: 'o' + i, type: 'button', style: active ? S.chipOn : S.chip,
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
            key: 'r', type: 'range', min: min, max: max, step: step, value: cur,
            style: { flex: '1', accentColor: 'rgba(76,141,255,.9)' },
            onChange: function (e) { setValue(id, Number(e.target.value)); },
          }),
          React.createElement('span', { key: 'v', style: { minWidth: '3.2em', textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }, String(cur)),
        ]));
      } else if (w.type === 'text') {
        body.push(React.createElement(w.multiline ? 'textarea' : 'input', {
          key: 't', type: w.multiline ? undefined : 'text', rows: w.multiline ? 3 : undefined,
          value: typeof value === 'string' ? value : '', placeholder: w.placeholder || '',
          style: w.multiline ? Object.assign({}, S.input, { resize: 'vertical' }) : S.input,
          onChange: function (e) { setValue(id, e.target.value); },
        }));
      } else if (w.type === 'metric') {
        var mv = evalExpr(w.value, values, 0);
        body.push(React.createElement('div', { key: 'mv', style: S.metricRow }, [
          React.createElement('span', { key: 'n', style: S.metricNum }, fmtNum(mv, w.digits)),
          w.unit ? React.createElement('span', { key: 'u', style: S.metricUnit }, w.unit) : null,
        ]));
      } else if (w.type === 'progress') {
        var pv = numOf(evalExpr(w.value, values, 0));
        var pmax = typeof w.max === 'number' ? w.max : 100;
        var pct = pmax > 0 && Number.isFinite(pv) ? Math.max(0, Math.min(100, (pv / pmax) * 100)) : 0;
        body.push(React.createElement('div', { key: 'pb', style: S.progressTrack }, [
          React.createElement('div', { key: 'fill', style: Object.assign({}, S.progressFill, { width: pct + '%' }) }),
        ]));
        body.push(React.createElement('div', { key: 'pl', style: S.progressLabel }, fmtNum(pv, 0) + ' / ' + fmtNum(pmax, 0)));
      } else if (w.type === 'badge') {
        var bv = w.text !== undefined ? evalExpr(w.text, values, 0) : evalExpr(w.value, values, 0);
        body.push(React.createElement('span', { key: 'bg', style: S.badgeChip }, String(bv === undefined || bv === null ? '' : bv)));
      } else {
        body.push(React.createElement('div', { key: 'u', style: S.hint }, '未知控件类型: ' + String(w.type)));
      }

      return React.createElement('div', { key: key, style: S.widget }, [
        React.createElement('div', { key: 'lb', style: S.label }, w.label || id),
      ].concat(body));
    }

    function DataTable(props) {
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

    function summaryRows(data, values) {
      var labels = {};
      normalise(data).forEach(function (st) {
        (st.widgets || []).forEach(function (w) { if (w && w.id) labels[w.id] = w.label || w.id; });
      });
      var rows = [];
      Object.keys(values).forEach(function (k) {
        var v = values[k];
        if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) return;
        rows.push({ label: labels[k] || k, value: Array.isArray(v) ? v.join(' / ') : String(v) });
      });
      return rows;
    }

    var STORE_PREFIX = 'dsh-inline-cards:v1:';

    function hashCode(str) {
      var h = 5381;
      for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
      return (h >>> 0).toString(36);
    }

    function store() {
      try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; }
    }

    function loadCard(code) {
      var s = store();
      if (!s) return null;
      try {
        var raw = s.getItem(STORE_PREFIX + hashCode(code));
        if (!raw) return null;
        var o = JSON.parse(raw);
        if (!o || o.v !== 1) return null;
        return { values: o.values && typeof o.values === 'object' ? o.values : {}, step: typeof o.step === 'number' ? o.step : 0, done: !!o.done };
      } catch (e) { return null; }
    }

    function saveCard(code, values, step, done, sensitive) {
      var s = store();
      if (!s) return;
      try {
        var safe = {};
        Object.keys(values || {}).forEach(function (k) { if (!(sensitive && sensitive[k])) safe[k] = values[k]; });
        s.setItem(STORE_PREFIX + hashCode(code), JSON.stringify({ v: 1, values: safe, step: step, done: done }));
      } catch (e) {}
    }

    function clearCard(code) {
      var s = store();
      if (!s) return;
      try { s.removeItem(STORE_PREFIX + hashCode(code)); } catch (e) {}
    }

    function InlineCard(props) {
      var code = props && typeof props.code === 'string' ? props.code : '';
      var data = parseCard(code);
      if (data) {
        if (Array.isArray(data.steps)) data.steps = data.steps.map(function (st) {
          var e = expandAliases(st);
          if (Array.isArray(e.widgets)) e.widgets = e.widgets.map(expandAliases);
          return e;
        });
        if (Array.isArray(data.widgets)) data.widgets = data.widgets.map(expandAliases);
      }

      var stepPair = React.useState(function () { var r = loadCard(code); return r ? Math.max(0, r.step | 0) : 0; });
      var stepIndex = stepPair[0];
      var setStep = stepPair[1];
      var valPair = React.useState(function () { var r = loadCard(code); return r ? r.values : {}; });
      var values = valPair[0];
      var setValues = valPair[1];
      var donePair = React.useState(function () { var r = loadCard(code); return r ? r.done : false; });
      var done = donePair[0];
      var setDone = donePair[1];

      if (!data) return errBox('card 围栏里不是合法 JSON', code.slice(0, 400));

      var steps = normalise(data);
      if (steps.length > LIMITS.cardSteps) return errBox('card 步数超限', steps.length + ' 步，上限 ' + LIMITS.cardSteps);
      for (var si = 0; si < steps.length; si++) {
        var wl = steps[si] && steps[si].widgets;
        if (Array.isArray(wl) && wl.length > LIMITS.cardWidgets) return errBox('card 控件过多', '第 ' + (si + 1) + ' 步有 ' + wl.length + ' 个控件，上限 ' + LIMITS.cardWidgets);
      }

      var sensitive = {};
      steps.forEach(function (st) {
        (st.widgets || []).forEach(function (w) {
          if (w && w.id && (w.sensitive || w.inputType === 'password')) sensitive[w.id] = true;
        });
      });

      var idx = Math.min(Math.max(stepIndex, 0), steps.length - 1);
      var step = steps[idx] || {};
      var widgets = Array.isArray(step.widgets) ? step.widgets : [];
      var defaults = {};
      steps.forEach(function (st) {
        (st.widgets || []).forEach(function (w) {
          if (!w || !w.id) return;
          if (w.type === 'radio' || w.type === 'multi' || w.type === 'checkbox') return;
          if (w.value !== undefined && typeof w.value !== 'object') defaults[w.id] = w.value;
          else if (w.type === 'slider' && typeof w.min === 'number') defaults[w.id] = w.min;
        });
      });
      var view = Object.assign({}, defaults, values);

      function persist(v, s, d) { saveCard(code, v, s, d, sensitive); }
      function setValue(id, v) {
        var next = Object.assign({}, values);
        next[id] = v;
        setValues(next);
        persist(next, idx, done);
      }

      var head = [];
      if (data.title) head.push(React.createElement('div', { key: 'ti', style: S.title }, data.title));
      if (data.subtitle) head.push(React.createElement('div', { key: 'su', style: S.subtitle }, data.subtitle));
      if (steps.length > 1) head.push(React.createElement('div', { key: 'pr', style: S.subtitle }, '第 ' + (idx + 1) + ' / ' + steps.length + ' 步'));

      var body = [];
      if (step.title) body.push(React.createElement('div', { key: 'st', style: S.stepTitle }, step.title));
      if (step.text) body.push(React.createElement('div', { key: 'sx', style: S.text }, renderLines(step.text)));
      widgets.forEach(function (w, i) { body.push(renderWidget(w, 'w' + i, view, setValue)); });

      var foot = [];
      if (idx > 0) foot.push(React.createElement('button', { key: 'pv', type: 'button', style: S.btn, onClick: function () { setStep(idx - 1); persist(values, idx - 1, done); } }, '上一步'));
      if (idx < steps.length - 1) foot.push(React.createElement('button', { key: 'nx', type: 'button', style: S.btnMain, onClick: function () { setStep(idx + 1); persist(values, idx + 1, done); } }, '下一步'));
      else foot.push(React.createElement('button', { key: 'dn', type: 'button', style: S.btnMain, onClick: function () { setDone(!done); persist(values, idx, !done); } }, done ? '收起结果' : '完成'));
      foot.push(React.createElement('button', {
        key: 'rs', type: 'button', style: S.btn,
        onClick: function () { clearCard(code); setValues({}); setStep(0); setDone(false); },
      }, '重置'));
      foot.push(React.createElement('span', { key: 'hi', style: S.hint }, done ? '结果只在本页，不回传' : '选择只存在本页'));

      var tail = [];
      if (done) {
        var rows = summaryRows(data, view);
        tail.push(React.createElement('div', { key: 'sum', style: S.sumBox },
          rows.length === 0
            ? React.createElement('div', { style: { opacity: 0.6 } }, '还没有选择')
            : rows.map(function (r, i) {
                return React.createElement('div', { key: 'r' + i, style: S.sumRow },
                  React.createElement('span', { style: { opacity: 0.65 } }, r.label + '：'),
                  React.createElement('span', { style: { fontWeight: 600 } }, r.value));
              })));
      }
      return React.createElement('div', { style: S.wrap }, head.concat(body, [React.createElement('div', { key: 'ft', style: S.foot }, foot)], tail));
    }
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

    function FlowDiagram(props) {
      var flow = parseFlow(props && typeof props.code === 'string' ? props.code : '');
      if (!flow) return errBox('flow 围栏解析失败', 'DSL: a: 文字 / a -> b : 标签；或 JSON {nodes, edges}');
      if (flow.tooMany) return errBox('flow 节点超限', flow.tooMany + ' 个节点，上限 ' + LIMITS.flowNodes);
      var head = [];
      if (flow.title) head.push(React.createElement('div', { key: 't', style: { fontSize: '0.95em', opacity: 0.72, marginBottom: '7px' } }, flow.title));
      return React.createElement('div', { style: S.svgWrap }, head.concat([flowSvg(flow).box]));
    }

    function MermaidDiagram(props) {
      var flow = parseMermaid(props && typeof props.code === 'string' ? props.code : '');
      if (!flow) return errBox('mermaid 解析失败', '支持 graph/flowchart：A[文字] -->|标签| B[文字]');
      if (flow.tooMany) return errBox('mermaid 节点超限', flow.tooMany + ' 个节点，上限 ' + LIMITS.flowNodes);
      return React.createElement('div', { style: S.svgWrap }, [flowSvg(flow).box]);
    }

    // ---------- chart ----------

    var LIMITS = { blockBytes: 65536, treeRows: 2000, chartPoints: 2000, tableRows: 500, flowNodes: 200, cardSteps: 20, cardWidgets: 30 };

    function byteLen(str) {
      try { return new TextEncoder().encode(str).length; } catch (e) { return str.length; }
    }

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

    function Chart(props) {
      var spec = parseJsonObject(props && typeof props.code === 'string' ? props.code : '');
      if (!spec) return errBox('chart 需要 JSON', '{"type":"bar|line|pie","labels":["A","B"],"series":[{"name":"x","values":[1,2]}]}');
      var type = spec.type === 'line' || spec.type === 'pie' ? spec.type : 'bar';
      var labels = Array.isArray(spec.labels) ? spec.labels.map(String) : [];
      var seriesIn = Array.isArray(spec.series) && spec.series.length ? spec.series : [{ name: spec.name || '', values: spec.values || [] }];
      var raw = seriesIn.map(function (x) {
        if (!x || typeof x !== 'object') return x;
        return {
          name: x.name !== undefined ? x.name : (x.n !== undefined ? x.n : ''),
          values: Array.isArray(x.values) ? x.values : (Array.isArray(x.v) ? x.v : []),
        };
      });
      var series = raw.filter(function (s) { return s && Array.isArray(s.values); }).map(function (s) {
        return { name: String(s.name || ''), values: s.values.map(function (v) { return Number(v) || 0; }) };
      });
      if (!labels.length || !series.length) return errBox('chart 数据为空', '需要 labels 与 series[].values');
      var totalPoints = 0;
      series.forEach(function (x) { totalPoints += x.values.length; });
      if (totalPoints > LIMITS.chartPoints) return errBox('chart 数据点超限', totalPoints + ' 点，上限 ' + LIMITS.chartPoints);

      var hoverPair = React.useState(null);
      var hover = hoverPair[0];
      var setHover = hoverPair[1];

      var W = Math.max(380, Math.min(920, labels.length * 72 + 80));
      var H = 250;
      var padL = 46, padR = 18, padB = 40, padT = (series.length > 1 || series[0].name) ? 40 : 24;
      var innerW = W - padL - padR, innerH = H - padT - padB;
      var maxV = 1;
      series.forEach(function (s) { s.values.forEach(function (v) { if (v > maxV) maxV = v; }); });
      var kids = [];
      var head = [];
      if (spec.title) head.push(React.createElement('div', { key: 't', style: { fontSize: '0.95em', opacity: 0.7, marginBottom: '6px' } }, spec.title));

      function tipText(label, name, value) {
        return label + '：' + value + (name && series.length > 1 ? '（' + name + '）' : '');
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
        var total = 0;
        vals.forEach(function (v) { total += Math.abs(v); });
        if (!total) total = 1;
        var cx = W / 2, cy = padT + innerH / 2, r = Math.min(W / 2 - 40, innerH / 2 - 6);
        var a = -Math.PI / 2;
        vals.forEach(function (v, i) {
          var frac = Math.abs(v) / total;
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
          if (vals.length === 1) kids.push(React.createElement('circle', Object.assign({ cx: cx, cy: cy, r: r }, common)));
          else kids.push(React.createElement('path', Object.assign({ d: arcPath(cx, cy, r, a, a1) }, common)));
          a = a1;
        });
        labels.forEach(function (lb, i) {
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
          }, String(Math.round(maxV * (1 - g / 3) * 100) / 100)));
        }
        var band = innerW / labels.length;
        labels.forEach(function (lb, i) {
          kids.push(React.createElement('text', {
            key: 'lx' + i, x: padL + band * (i + 0.5), y: padT + innerH + 16,
            fontSize: 12.5, fill: 'currentColor', opacity: hover && hover.i === i ? 1 : 0.62, textAnchor: 'middle',
          }, lb));
        });

        if (type === 'bar') {
          var groupW = Math.min(36, band * 0.68);
          var barW = Math.max(3, groupW / series.length);
          series.forEach(function (s, si) {
            s.values.forEach(function (v, i) {
              var h = Math.max(0, (Math.abs(v) / maxV) * innerH);
              var x = padL + band * i + (band - groupW) / 2 + barW * si;
              var w = Math.max(2, barW - 2);
              var text = tipText(labels[i], s.name, v);
              kids.push(React.createElement('rect', Object.assign({
                key: 'b' + si + '_' + i, x: x, y: padT + innerH - h, width: w, height: h, rx: 2,
                fill: PALETTE[si % PALETTE.length],
                fillOpacity: hover ? (isHot(si, i) ? 1 : 0.5) : 0.9,
              }, hotProps(si, i, x + w / 2, padT + innerH - h, text, PALETTE[si % PALETTE.length]))));
            });
          });
        } else {
          series.forEach(function (s, si) {
            var pts = s.values.map(function (v, i) {
              return (padL + band * (i + 0.5)) + ',' + (padT + innerH - (Math.abs(v) / maxV) * innerH);
            }).join(' ');
            kids.push(React.createElement('polyline', { key: 'ln' + si, points: pts, fill: 'none', stroke: PALETTE[si % PALETTE.length], strokeWidth: 2 }));
            s.values.forEach(function (v, i) {
              var px = padL + band * (i + 0.5);
              var py = padT + innerH - (Math.abs(v) / maxV) * innerH;
              var text = tipText(labels[i], s.name, v);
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
        var tw = measurePx(hover.text, 13) + 18;
        var bx = Math.min(Math.max(hover.x - tw / 2, 4), W - tw - 4);
        var by = Math.max(hover.y - 34, 4);
        kids.push(React.createElement('g', { key: 'tip', 'aria-hidden': true }, [
          React.createElement('rect', { key: 'bg', x: bx, y: by, width: tw, height: 24, rx: 6, fill: 'rgba(28,32,40,.94)', stroke: 'rgba(255,255,255,.16)' }),
          React.createElement('text', {
            key: 'tx', x: bx + tw / 2, y: by + 12.5, fontSize: 13, fill: '#fff',
            textAnchor: 'middle', dominantBaseline: 'middle',
          }, hover.text),
        ]));
      }

      return React.createElement('div', { style: S.svgWrap }, head.concat([
        React.createElement('svg', {
          key: 'svg', viewBox: '0 0 ' + W + ' ' + H, width: '100%',
          style: { maxWidth: W + 'px', height: 'auto', display: 'block', color: 'inherit' },
          role: 'img', 'aria-label': spec.title || '图表',
        }, kids),
      ]));
    }

    // ---------- tree ----------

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

    function TreeView(props) {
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

    function parseTabs(text) {
      var tabs = [];
      var cur = null;
      text.split('\n').forEach(function (raw) {
        var m = raw.match(/^\s*==\s*(.+?)\s*$/);
        if (m) { cur = { title: m[1], lines: [] }; tabs.push(cur); return; }
        if (cur) cur.lines.push(raw);
      });
      return tabs.length ? tabs : null;
    }

    function renderLines(text) {
      var raw = String(text || '').split('\n');
      var out = [];
      raw.forEach(function (line, i) {
        var trimmed = line.replace(/\s+$/, '');
        if (!trimmed.trim()) { out.push(React.createElement('div', { key: 'sp' + i, style: { height: '0.45em' } })); return; }
        var m = trimmed.match(/^(\s*)[-*•·]\s+(.*)$/);
        if (m) {
          var depth = Math.floor(m[1].replace(/\t/g, '  ').length / 2);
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

    function TabsView(props) {
      var tabs = parseTabs(props && typeof props.code === 'string' ? props.code : '');
      if (!tabs) return errBox('tabs 需要分段', '每段用 == 标题 开头');
      var idxPair = React.useState(0);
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

    function Timeline(props) {
      var items = parseTimeline(props && typeof props.code === 'string' ? props.code : '');
      if (!items.length) return errBox('timeline 为空', '每行：时间 | 标题 | 状态');
      function dot(status) {
        var s = String(status || '').toLowerCase();
        if (s === 'ok' || s === 'done' || s === 'pass') return 'rgba(62,207,142,.95)';
        if (s === 'warn' || s === 'wip') return 'rgba(201,134,26,.95)';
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

    function Callout(props) {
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

    var FENCES = {
      card: InlineCard,
      data: DataTable,
      flow: FlowDiagram,
      mermaid: MermaidDiagram,
      chart: Chart,
      tree: TreeView,
      tabs: TabsView,
      timeline: Timeline,
      callout: Callout,
      note: Callout,
      warn: Callout,
    };

    class FenceBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { failed: false, msg: '' };
      }
      static getDerivedStateFromError(error) {
        return { failed: true, msg: String(error && error.message ? error.message : error) };
      }
      render() {
        if (this.state.failed) {
          return errBox('这个围栏渲染失败，已降级', this.state.msg + '\n\n原始内容：\n' + String(this.props.code || '').slice(0, 300));
        }
        return this.props.children;
      }
    }

    function FenceLayer(props) {
      var owner = props && props.owner ? props.owner : (props || {});
      var fence = owner.fence ? owner.fence : owner;
      var lang = typeof fence.lang === 'string' ? fence.lang.toLowerCase() : '';
      var code = typeof fence.code === 'string' ? fence.code : '';
      var Comp = FENCES[lang];
      if (!Comp) return props && props.children !== undefined ? props.children : null;
      var size = byteLen(code);
      if (size > LIMITS.blockBytes) {
        return errBox('围栏内容超限', lang + ' 块 ' + size + ' 字节，上限 ' + LIMITS.blockBytes + ' 字节');
      }
      return React.createElement(FenceBoundary, { code: code, lang: lang },
        React.createElement(Comp, { code: code, lang: lang }));
    }

    var STYLE_ID = 'dsh-inline-cards-code-font';

    function installCodeFont() {
      try {
        if (typeof document === 'undefined') return function () {};
        var existing = document.getElementById(STYLE_ID);
        if (existing) return function () {};
        var el = document.createElement('style');
        el.id = STYLE_ID;
        el.textContent = [
          '[class*="_markdown_"] pre,[data-markdown-variant] pre{font-size:1em !important;line-height:1.68 !important}',
          '[class*="_markdown_"] pre code{font-size:inherit !important}',
        ].join('');
        document.head.appendChild(el);
        return function () { try { el.remove(); } catch (e) {} };
      } catch (e) {
        return function () {};
      }
    }

    function apply(ctx) {
      ctx.effect(function () { return installCodeFont(); }, 'inline-cards: code font');
      ctx.slots.inject('conversation.chat.markdown.fence', function () {
        return ctx.slots.register({
          name: 'conversation.chat.markdown.fence',
          id: 'dsh-plugin-inline-cards/fence/layer',
          order: -100,
        }, FenceLayer);
      });
    }

    exports.apply = apply;
    exports.installCodeFont = installCodeFont;
    exports.inject = inject;
    exports.InlineCard = InlineCard;
    exports.FlowDiagram = FlowDiagram;
    exports.MermaidDiagram = MermaidDiagram;
    exports.Chart = Chart;
    exports.TreeView = TreeView;
    exports.DataTable = DataTable;
    exports.TabsView = TabsView;
    exports.Timeline = Timeline;
    exports.Callout = Callout;
    exports.FenceLayer = FenceLayer;
    exports.FenceBoundary = FenceBoundary;
    return module.exports;
  },
});
