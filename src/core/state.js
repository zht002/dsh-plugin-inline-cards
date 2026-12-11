import { isSafeKey } from './security.js';

export function fieldKey(widget, index, stepIndex = 0) {
  return widget.id || (stepIndex ? 'step' + stepIndex + '-w' : 'w') + index;
}
export function stateFields(steps) {
  const allowed = new Set();
  const sensitive = new Set();
  for (const [stepIndex,step] of steps.entries()) {
    step.widgets.forEach((widget, index) => {
      const key = fieldKey(widget, index, stepIndex);
      allowed.add(key);
      if (widget.sensitive || widget.inputType === 'password') sensitive.add(key);
    });
  }
  return { allowed, sensitive };
}
export function filterState(values, { allowed, sensitive }) {
  return Object.fromEntries(Object.entries(values ?? {}).filter(([key, value]) =>
    isSafeKey(key) && allowed.has(key) && !sensitive.has(key) &&
    (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value) ||
     (Array.isArray(value) && value.length <= 100 && value.every(item => typeof item === 'string' || typeof item === 'boolean' || Number.isFinite(item))))));
}

