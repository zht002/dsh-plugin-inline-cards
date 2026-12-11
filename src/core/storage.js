import { filterState } from './state.js';

const PREFIX = 'dsh-inline-cards:v2:';
const STATE_VERSION = 3;
const TTL = 30 * 86400000;
const MAX_RECORD = 48 * 1024;
const MAX_TOTAL = 512 * 1024;
const MAX_ENTRIES = 64;

export function storageKey(identity) {
  if (!identity) return null;
  const ids = [identity.sessionId, identity.messageId, identity.fenceId];
  if (!ids.every(id => typeof id === 'string' && id.length > 0 && id.length <= 256)) return null;
  return PREFIX + JSON.stringify(ids);
}
// 围栏契约不提供 sessionId/messageId/fenceId，identity 缺失时回退到内容指纹，
// 否则持久化在真实渲染路径上恒为空转（0.3.0 回归）。
function keyFor(identity, code) {
  const key = storageKey(identity);
  if (key) return key;
  return PREFIX + 'code:' + signature(code);
}
function fitRecord(record, limit) {
  if (JSON.stringify(record).length <= limit) return record;
  const values = { ...record.values };
  const keys = Object.keys(values).sort((a, b) => String(values[b]).length - String(values[a]).length);
  for (const key of keys) {
    const value = values[key];
    if (typeof value === 'string' && value.length > 64) values[key] = value.slice(0, 64) + '…';
    else delete values[key];
    const candidate = { ...record, values };
    if (JSON.stringify(candidate).length <= limit) return candidate;
  }
  return { ...record, values: {} };
}
function storage() {
  try { return globalThis.localStorage; } catch { return null; }
}
const valid = (record, now) => record && (record.v === 2 || record.v === STATE_VERSION) &&
  Number.isFinite(record.savedAt) && record.savedAt <= now + 60000 && record.savedAt + TTL >= now;

function clean(store, now, nextKey, nextSize) {
  const keep = [];
  for (let i = store.length - 1; i >= 0; i--) {
    const key = store.key(i);
    if (!key?.startsWith(PREFIX) || key === nextKey) continue;
    try {
      const raw = store.getItem(key);
      const record = raw.length <= MAX_RECORD ? JSON.parse(raw) : null;
      if (!valid(record, now)) store.removeItem(key);
      else keep.push({ key, size: raw.length, savedAt: record.savedAt });
    } catch { store.removeItem(key); }
  }
  keep.sort((a, b) => b.savedAt - a.savedAt);
  let size = nextSize;
  for (const [index, record] of keep.entries()) {
    size += record.size;
    if (index >= MAX_ENTRIES - 1 || size > MAX_TOTAL) store.removeItem(record.key);
  }
}
// The fingerprint detects an edited document inside an already isolated identity.
function signature(code) {
  let left = 2166136261, right = 5381;
  for (const char of code) {
    left = Math.imul(left ^ char.codePointAt(0), 16777619);
    right = Math.imul(right, 33) ^ char.codePointAt(0);
  }
  return [code.length, left >>> 0, right >>> 0].join(':');
}
export function loadCard(identity, code, fields) {
  const key = keyFor(identity, code);
  if (!key) return null;
  try {
    const store = storage(), raw = store?.getItem(key);
    if (!raw) return null;
    if (raw.length > MAX_RECORD) { store.removeItem(key); return null; }
    const record = JSON.parse(raw);
    if (!valid(record, Date.now()) || record.signature !== signature(code)) {
      store.removeItem(key);
      return null;
    }
    const state = { values: filterState(record.values, fields), step: Number.isSafeInteger(record.step) ? record.step : 0, done: record.done === true };
    if (record.v === 2) {
      const migrated = JSON.stringify({ v: STATE_VERSION, savedAt:record.savedAt, signature:record.signature, ...state });
      if (migrated.length <= MAX_RECORD) try { store.setItem(key,migrated); } catch { /* A read still succeeds under quota pressure. */ }
    }
    return state;
  } catch { return null; }
}
export function saveCard(identity, code, values, step, done, fields) {
  const key = keyFor(identity, code), store = storage();
  if (!key || !store) return;
  try {
    const savedAt = Date.now();
    const record = { v: STATE_VERSION, savedAt, signature: signature(code), values: filterState(values, fields), step, done };
    // 超限时逐字段截断/丢弃，而不是把整条记录删掉（用户会以为状态凭空消失）。
    const raw = JSON.stringify(fitRecord(record, MAX_RECORD));
    clean(store, savedAt, key, raw.length);
    store.setItem(key, raw);
  } catch { /* The component stays usable if storage is unavailable. */ }
}
export function clearCard(identity, code) {
  const key = keyFor(identity, code);
  if (!key) return;
  try { storage()?.removeItem(key); } catch {}
}
