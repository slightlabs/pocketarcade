import type { ReactNode } from 'react';

/** Helpers for the preview drawings in each game's `preview.tsx`. */

export const C = { bg: '#0b1530', cyan: '#2dd4bf', teal: '#14b8a6', amber: '#fbbf24', red: '#f87171', text: '#e6edf7', panel: '#16264d' };

export const svg = (children: ReactNode) => (
  <svg viewBox="0 0 120 80" role="img" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
    <rect width="120" height="80" fill={C.bg} />
    {children}
  </svg>
);
