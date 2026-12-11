export const mediaStyles = `
figure.dshic-media {
  display: grid;
  gap: 10px;
  margin-inline: 0;
  justify-items: start;
}
.dshic-media > figcaption { margin: 0; font-weight: 650; color: inherit; }
.dshic-media-source { margin-inline-start: 8px; font-weight: 400; font-size: .85em; color: var(--dshic-muted); }
.dshic-media > .dshic-media-asset {
  box-sizing: border-box;
  display: block;
  max-width: 100%;
  max-height: min(56vh, 24rem);
  width: auto;
  height: auto;
  margin: 0;
  object-fit: contain;
  border-radius: 9px;
}
.dshic-media > audio.dshic-media-asset { width: min(100%, 28rem); min-height: 44px; }
.dshic-media > .dshic-media-asset[hidden] { display: none; }
.dshic-media-message {
  box-sizing: border-box;
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--dshic-edge);
  border-radius: 9px;
  background: var(--dshic-tile);
  color: var(--dshic-muted);
}
.dshic-media-message strong { color: inherit; }
.dshic-media-actions { display: flex; flex-wrap: wrap; gap: 8px; }
`;
