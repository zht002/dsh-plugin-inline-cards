import { light } from './light.js';
import { dark } from './dark.js';

export function themeStyle(mode = 'auto') {
  const selected = mode === 'light' ? light : mode === 'dark' ? dark : null;
  const inherit = {
    background: 'transparent', text: 'inherit', border: 'color-mix(in srgb,currentColor 24%,transparent)',
    accent: 'var(--dsw-alias-color-text-brand, light-dark(#185aac,#89b9ff))',
    success: 'light-dark(#087650,#72d9a8)', warning: 'light-dark(#935700,#f8c978)', error: 'light-dark(#ac253e,#ffa2a9)',
  };
  return {
    ...(selected ? { colorScheme:mode, background:selected.background, color:selected.text } : {}),
    ...Object.fromEntries(Object.entries(selected ?? inherit).map(([key,val]) => ['--ic-' + key, val])),
    '--ic-font':'inherit', '--ic-radius':'8px', '--ic-gap':'12px',
  };
}

