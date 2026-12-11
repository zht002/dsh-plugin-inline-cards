import { safeData, byteLen, LIMITS } from './security.js';
const cache = new Map();
const MAX_CACHE_ENTRIES = 24;
export function parseJsonObject(code) {
  if (typeof code !== 'string' || code.length > LIMITS.blockBytes) return null;
  if (cache.has(code)) {
    const cached = cache.get(code);
    cache.delete(code);
    cache.set(code, cached);
    return cached;
  }
  let result = null;
  try {
    if (byteLen(code) <= LIMITS.blockBytes) {
      const value = safeData(JSON.parse(code));
      if (value && typeof value === 'object') result = freeze(value);
    }
  } catch {}
  if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
  cache.set(code, result);
  return result;
}
function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

var ALIAS = { t: 'type', l: 'label', i: 'id', o: 'options', u: 'unit', d: 'digits', b: 'bind', p: 'placeholder', m: 'max', n: 'min', s: 'step', v: 'value', c: 'columns', r: 'rows' };

export function expandAliases(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  var out = Object.create(null);
  Object.assign(out,obj);
  for (const [short,long] of Object.entries(ALIAS)) {
    if (Object.hasOwn(obj,short) && !Object.hasOwn(obj,long)) out[long]=obj[short];
    delete out[short];
  }
  return out;
}

export function parseCard(code) {
  const value = parseJsonObject(code);
  return Array.isArray(value) ? null : value;
}
