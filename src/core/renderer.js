import React from 'react';
import { byteLen, LIMITS } from './security.js';
import { errBox, FenceBoundary } from './error.js';
import { registry } from './registry.js';
export function FenceLayer(props) {
  var owner = props && props.owner ? props.owner : (props || {});
  var fence = owner.fence ? owner.fence : owner;
  var lang = typeof fence.lang === 'string' ? fence.lang.toLowerCase() : '';
  var code = typeof fence.code === 'string' ? fence.code : '';
  var entry = registry.get(lang);
  if (!entry || fence.streaming === true) return props && props.children !== undefined ? props.children : null;
  const limit = Math.min(entry.limits?.blockBytes ?? LIMITS.blockBytes,LIMITS.blockBytes);
  const size = code.length > limit ? code.length : byteLen(code);
  if (size > limit) {
    return errBox('围栏内容超限', lang + ' 块上限 ' + limit + ' UTF-8 字节');
  }
  try { if (!entry.schema.validate(code)) return errBox(entry.error, ''); }
  catch { return errBox(entry.error, ''); }
  return React.createElement(FenceBoundary, { key: lang + ':' + code, code: code, lang: lang },
    React.createElement(entry.render, { code, lang, defaults: entry.defaults }));
}
