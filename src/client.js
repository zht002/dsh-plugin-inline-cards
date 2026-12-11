import { InlineCard } from './components/input/card.js';
import { Chart } from './components/charts/chart.js';
import { FlowDiagram, MermaidDiagram } from './components/diagrams/flow.js';
import { TreeView } from './components/diagrams/tree.js';
import { DataTable } from './components/display/table.js';
import { TabsView, Timeline, Callout } from './components/display/text.js';
import { FenceLayer } from './core/renderer.js';
import { FenceBoundary } from './core/error.js';
import { layoutStyles } from './components/layout/styles.js';
import { mediaStyles } from './components/display/media-styles.js';
export const inject = ['slots'];
var STYLE_ID = 'dsh-inline-cards-code-font';

export function installCodeFont() {
  try {
    if (typeof document === 'undefined') return function () {};
    var existing = document.getElementById(STYLE_ID);
    if (existing) return function () {};
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = [
      '[class*="_markdown_"] pre,[data-markdown-variant] pre{font-size:1em !important;line-height:1.68 !important}',
      '[class*="_markdown_"] pre code{font-size:inherit !important}',
      layoutStyles,
      mediaStyles,
    ].join('');
    document.head.appendChild(el);
    return function () { try { el.remove(); } catch (e) {} };
  } catch (e) {
    return function () {};
  }
}

export function apply(ctx) {
  ctx.effect(function () { return installCodeFont(); }, 'inline-cards: code font');
  ctx.slots.inject('conversation.chat.markdown.fence', function () {
    return ctx.slots.register({
      name: 'conversation.chat.markdown.fence',
      id: 'dsh-plugin-inline-cards/fence/layer',
      order: -100,
    }, FenceLayer);
  });
}

export { InlineCard, Chart, FlowDiagram, MermaidDiagram, TreeView, DataTable, TabsView, Timeline, Callout };
export { FenceLayer, FenceBoundary };

export { ComponentRegistry, registerComponent } from './core/registry.js';
