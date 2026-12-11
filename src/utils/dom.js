import React from 'react';

export function svgDownload() {
  return React.createElement('button', {
    key: 'svg-download', type: 'button',
    onClick(event) {
      const svg = event.currentTarget.parentElement.querySelector('svg');
      if (!svg) return;
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const content = new XMLSerializer().serializeToString(clone);
      const url = URL.createObjectURL(new Blob([content], { type: 'image/svg+xml' }));
      const link = document.createElement('a');
      link.download = 'dsh-chart.svg';
      link.href = url;
      try { link.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    },
  }, '导出 SVG');
}
