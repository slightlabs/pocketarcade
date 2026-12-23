import { svg } from '../../registry/draw';

const fan: [string, string, string][] = [
  ['Q', '♠', '#0f172a'],
  ['A', '♥', '#dc2626'],
  ['7', '♥', '#dc2626'],
  ['2', '♣', '#0f172a'],
];

export default svg(
  <>
    {fan.map(([r, s, col], k) => (
      <g key={`f${k}`} transform={`rotate(${(k - 1.5) * 12} 60 90)`}>
        <rect x="49" y="22" width="22" height="32" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
        <text x="52" y="31" fontSize="8" fill={col} fontWeight="800">
          {r}
        </text>
        <text x="60" y="46" fontSize="11" textAnchor="middle" fill={col}>
          {s}
        </text>
      </g>
    ))}
  </>,
);
