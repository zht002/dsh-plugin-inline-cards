export function numOf(v) {
  var n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : NaN;
}

export function fmtNum(v, digits) {
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return v;
  var n = numOf(v);
  if (!Number.isFinite(n)) return typeof v === 'string' ? v : '—';
  var d = typeof digits === 'number' ? Math.max(0, Math.min(6, digits)) : 0;
  return d === 0 ? String(Math.round(n)) : n.toFixed(d);
}

export function evalExpr(v, values, depth) {
  var d = depth || 0;
  if (d > 12) return '—';
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(function (x) { return evalExpr(x, values, d + 1); });
  if (Object.prototype.hasOwnProperty.call(v, 'ref')) return values && Object.hasOwn(values, v.ref) ? values[v.ref] : undefined;
  var raw = Array.isArray(v.args) ? v.args : [];
  if (raw.length > 32) return '—';
  if (v.op === 'if') return evalExpr(raw[evalExpr(raw[0], values, d + 1) ? 1 : 2], values, d + 1);
  if (v.op === 'and') return raw.every(x => Boolean(evalExpr(x, values, d + 1)));
  if (v.op === 'or') return raw.some(x => Boolean(evalExpr(x, values, d + 1)));
  var a = raw.map(function (x) { return evalExpr(x, values, d + 1); });
  var n0 = numOf(a[0]), n1 = numOf(a[1]);
  switch (v.op) {
    case 'add': return a.reduce(function (x, y) { return numOf(x) + numOf(y); }, 0);
    case 'sub': return n0 - n1;
    case 'mul': return a.reduce(function (x, y) { return numOf(x) * numOf(y); }, 1);
    case 'div': return n1 === 0 ? '不能除以零' : n0 / n1;
    case 'mod': return n1 === 0 ? '不能除以零' : n0 % n1;
    case 'min': return Math.min.apply(null, a.map(numOf));
    case 'max': return Math.max.apply(null, a.map(numOf));
    case 'round': return typeof a[1] === 'number' ? Number.isInteger(a[1]) && a[1] >= 0 && a[1] <= 8 ? Number(n0.toFixed(a[1])) : '精度无效' : Math.round(n0);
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
