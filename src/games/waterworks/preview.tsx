import { svg } from '../../registry/draw';

// 3×3 preview: pump in the middle, pipes branching out to taps.
const segs: [number, number, number, number, string][] = [
  [64, 48, 64, 24, '#38bdf8'],
  [64, 48, 88, 48, '#38bdf8'],
  [64, 48, 40, 48, '#38bdf8'],
  [40, 48, 40, 72, '#38bdf8'],
  [64, 24, 88, 24, '#38bdf8'],
  [88, 48, 88, 72, '#64748b'],
  [64, 72, 88, 72, '#64748b'],
];

export default svg(
  <>
    {segs.map(([x1, y1, x2, y2, c], k) => (
      <line key={`s${k}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth="7" strokeLinecap="round" />
    ))}
    <rect x="56" y="40" width="16" height="16" rx="3" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.5" />
    <circle cx="40" cy="72" r="5" fill="#e0f2fe" />
    <circle cx="88" cy="24" r="5" fill="#e0f2fe" />
    <circle cx="64" cy="72" r="5" fill="#94a3b8" />
  </>,
);
