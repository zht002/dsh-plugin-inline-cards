export const LIMITS = Object.freeze({ blockBytes: 65536, treeRows: 2000, chartPoints: 2000, tableRows: 500, tableCells: 8000, flowNodes: 200, cardSteps: 20, cardWidgets: 30, textRows: 600 });

export function byteLen(str) {
  try { return new TextEncoder().encode(str).length; } catch (e) { return str.length; }
}

const blocked = new Set(['__proto__','prototype','constructor']);
export function isSafeKey(key) {
  return typeof key === 'string' && key.length > 0 && key.length <= 128 && !blocked.has(key);
}
export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export function safeData(value) {
  const pending = [[value, 0]];
  let count = 0;
  while (pending.length) {
    const [item, depth] = pending.pop();
    if (++count > 16000 || depth > 24) throw Error('数据深度或大小超限');
    if (typeof item === 'number' && !Number.isFinite(item)) throw Error('只支持有限数值');
    if (item && typeof item === 'object') {
      for (const [key, child] of Object.entries(item)) {
        if (blocked.has(key)) throw Error('禁止原型键');
        pending.push([child, depth + 1]);
      }
    }
  }
  return value;
}
export function safeUrl(input) {
  if (typeof input !== 'string' || input.length > 2048 || /[\u0000-\u0020\u007f]/u.test(input)) throw Error('网址格式无效');
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('仅支持无凭据 HTTPS 地址');
  return url.href;
}

export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10) === value;
}
