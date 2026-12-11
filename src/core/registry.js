import { DeveloperViewer, developerNames } from '../components/developer/viewer.js';
import { EngineeringDiagram, engineeringNames } from '../components/diagrams/engineering.js';
import { InlineCard } from '../components/input/card.js';
import { extraCharts } from '../components/charts/extra.js';
import { Chart } from '../components/charts/chart.js';
import { FlowDiagram, MermaidDiagram } from '../components/diagrams/flow.js';
import { TreeView } from '../components/diagrams/tree.js';
import { DataTable } from '../components/display/table.js';
import { TabsView, Timeline, Callout } from '../components/display/text.js';
import { Layout, layoutNames } from '../components/layout/index.js';
import { Structured } from '../components/display/structured.js';
import { Media } from '../components/display/media.js';
import { LIMITS } from './security.js';
import { parseJsonObject } from './parser.js';

export class ComponentRegistry {
  #components = new Map();
  register(definition) {
    const { name, version, schema, render } = definition;
    if (typeof name !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(name) || this.#components.has(name)) throw Error('重复或无效的组件名: ' + name);
    if (!Number.isSafeInteger(version) || version < 1 || typeof schema?.validate !== 'function' || typeof render !== 'function') throw Error('组件契约无效');
    const limits = Object.freeze({ ...LIMITS, ...definition.limits });
    if (!Number.isSafeInteger(limits.blockBytes) || limits.blockBytes <= 0) throw Error('无效组件大小限制');
    const entry = Object.freeze({
      name,version,render,schema:Object.freeze({...schema}),limits,
      defaults:Object.freeze({...definition.defaults}),error:typeof definition.error === 'string' ? definition.error : '组件输入无效',
    });
    this.#components.set(name, entry);
    return () => { if (this.#components.get(name) === entry) this.#components.delete(name); };
  }
  get(name) { return this.#components.get(name); }
  list() { return [...this.#components.values()]; }
}

export const registry = new ComponentRegistry();
export const registerComponent = definition => registry.register(definition);
export function registerFence(name, render, schema = { kind: 'text', validate: () => true }, error = '组件输入无效') {
  return registry.register({ name, version: 1, schema, render, limits: LIMITS, error });
}
const json = { kind: 'json', validate: code => {
  const value = parseJsonObject(code);
  return value !== null && !Array.isArray(value);
} };
registerFence('card', InlineCard, json, 'card 围栏里不是合法 JSON');
registerFence('data', DataTable, json, 'data 需要 JSON');
registerFence('flow', FlowDiagram);
registerFence('mermaid', MermaidDiagram);
registerFence('chart', Chart, json, 'chart 需要 JSON');
for (const name of ['bar','line','pie',...extraCharts]) registerFence(name, Chart, json);
registerFence('tree', TreeView);
registerFence('tabs', TabsView);
registerFence('timeline', Timeline);
for (const name of ['callout', 'note', 'warn']) registerFence(name, Callout);

registerFence('form', InlineCard, json);
for (const name of layoutNames) registerFence(name,Layout,json);
for (const name of ['metric','metrics','progress','status','key-value']) registerFence(name,Structured,json);
for (const name of ['media','image','video','audio']) registerFence(name,Media,json);
for (const name of engineeringNames) registerFence(name,EngineeringDiagram,json);
for (const name of developerNames) registerFence(name,DeveloperViewer);
