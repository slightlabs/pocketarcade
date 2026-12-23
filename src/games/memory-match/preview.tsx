import { svg } from '../../registry/draw';

const cards: [number, number, string | null][] = [
  [30, 18, null],
  [56, 18, '#f87171'],
  [82, 18, null],
  [30, 52, '#fbbf24'],
  [56, 52, null],
  [82, 52, '#f87171'],
];

export default svg(
  <>
    {cards.map(([x, y, c]) => (
      <g key={`m${x}-${y}`}>
        <rect x={x} y={y} width="22" height="28" rx="4" fill={c ? '#f8fafc' : '#3b5bdb'} />
        {c ? <circle cx={x + 11} cy={y + 14} r="7" fill={c} /> : <rect x={x + 3} y={y + 3} width="16" height="22" rx="2.5" fill="none" stroke="rgba(255,255,255,0.4)" />}
      </g>
    ))}
  </>,
);
