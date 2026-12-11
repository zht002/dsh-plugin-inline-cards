export const layoutStyles = `
.dshic-layout,.dshic-media {
  color-scheme: light;
  --dshic-surface: light-dark(#f1f4f9,#1d2534);
  --dshic-tile: light-dark(#fff,#273243);
  --dshic-edge: light-dark(#d4dce8,#414d60);
  --dshic-muted: light-dark(#52647b,#acbbcf);
  --dshic-accent: light-dark(#285d9e,#9cc6ff);
  /* 工程图边标签用 var(--dshic-bg) 做描边底色；此前全仓无定义，暗色下会退回浅色 Canvas。 */
  --dshic-bg: light-dark(#fff,#1d2534);
  --dshic-gap: 10px;
  box-sizing: border-box;
  min-width: 0;
  margin-block: 0.65em;
  padding: 14px;
  border: 1px solid var(--dshic-edge);
  border-radius: 14px;
  background: var(--dshic-surface);
  background: color-mix(in srgb, var(--dshic-surface) 88%, var(--dsw-alias-bg-module-platform, var(--dshic-surface)));
  color: light-dark(#223047,#edf2fa);
  line-height: 1.55;
  text-shadow: none;
  overflow-wrap: anywhere;
}
body[data-ds-dark-theme] :is(.dshic-layout,.dshic-media)[data-layout-theme="auto"],
:is(.dshic-layout,.dshic-media)[data-layout-theme="dark"] { color-scheme: dark; }
:is(.dshic-layout,.dshic-media)[data-layout-theme="light"] { color-scheme: light; }

.dshic-layout:is([data-layout-kind="divider"],[data-layout-kind="spacer"]) {
  border: 0;
  padding: 0;
  background: transparent;
}
.dshic-layout[data-layout-kind="spacer"] { margin: 0; }
.dshic-layout .dshic-layout-divider {
  margin: 0;
  border: 0;
  border-block-start: 1px solid color-mix(in srgb, currentColor 40%, transparent);
}
.dshic-layout[data-layout-kind="divider"] .dshic-layout-divider {
  color: var(--dsw-alias-label-primary, inherit);
}

.dshic-layout-content { display: grid; min-width: 0; gap: 8px; }
.dshic-layout-title { display: block; font-weight: 650; }
.dshic-layout-text { min-width: 0; white-space: pre-wrap; }
.dshic-layout-items { display: grid; min-width: 0; gap: var(--dshic-gap); }
.dshic-layout-items:is([data-layout-items="grid"],[data-layout-items="card-group"]) {
  --dshic-column: calc((100% - (var(--dshic-columns) - 1) * var(--dshic-gap)) / var(--dshic-columns));
  grid-template-columns: repeat(auto-fit, minmax(min(100%, max(9rem, var(--dshic-column))), 1fr));
}
.dshic-layout-items[data-layout-items="row"] { display: flex; flex-wrap: wrap; }
.dshic-layout-items[data-layout-items="row"] > .dshic-layout-item { flex: 1 1 9rem; }
.dshic-layout-items[data-layout-items="column"] { gap: 0; }
.dshic-layout-item { min-width: 0; max-width: 100%; }
.dshic-layout-items:not([data-layout-items="column"]) > .dshic-layout-item,
.dshic-layout-slide {
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid var(--dshic-edge);
  border-radius: 9px;
  background: var(--dshic-tile);
}
.dshic-layout-items[data-layout-items="card-group"] > .dshic-layout-item { padding: 14px; }
.dshic-layout-items[data-layout-items="column"] > .dshic-layout-item { padding: 8px 4px; }
.dshic-layout-items[data-layout-items="column"] > .dshic-layout-item + .dshic-layout-item {
  border-block-start: 1px solid var(--dshic-edge);
}

.dshic-layout-accordion { display: grid; gap: 7px; min-width: 0; }
.dshic-layout .dshic-layout-accordion > details {
  margin: 0;
  min-width: 0;
  border: 1px solid var(--dshic-edge);
  border-radius: 9px;
  background: var(--dshic-tile);
}
.dshic-layout .dshic-layout-accordion > details > summary {
  box-sizing: border-box;
  min-height: 42px;
  padding: 10px 12px;
  border-radius: 8px;
  font-weight: 650;
  cursor: pointer;
}
.dshic-layout .dshic-layout-accordion > details > summary::marker { color: var(--dshic-accent); }
.dshic-layout .dshic-layout-details { padding: 10px 12px; border-block-start: 1px solid var(--dshic-edge); }

.dshic-layout-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 6px 12px;
  margin-block-start: 10px;
  font-variant-numeric: tabular-nums;
}
.dshic-layout-controls > span { color: var(--dshic-muted); }
:is(.dshic-layout .dshic-layout-controls,.dshic-media .dshic-media-actions) > button {
  min-height: 36px;
  padding: 5px 12px;
  border: 1px solid var(--dshic-edge);
  border-radius: 8px;
  background: var(--dshic-tile);
  color: inherit;
  font: inherit;
  line-height: 1.25;
  cursor: pointer;
}
.dshic-layout .dshic-layout-controls > button:disabled {
  background: transparent;
  color: var(--dshic-muted);
  cursor: default;
}
.dshic-layout .dshic-layout-controls > button:enabled:hover,
.dshic-media .dshic-media-actions > button:hover,
.dshic-layout .dshic-layout-accordion > details > summary:hover {
  background: color-mix(in srgb, var(--dshic-tile) 90%, var(--dshic-accent));
}
.dshic-layout .dshic-layout-controls > button:focus-visible,
.dshic-media .dshic-media-actions > button:focus-visible,
.dshic-layout .dshic-layout-accordion > details > summary:focus-visible {
  outline: 2px solid var(--dshic-accent);
  outline-offset: 2px;
}
`;
