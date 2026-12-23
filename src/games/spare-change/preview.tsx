import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="14" y="10" width="92" height="24" rx="5" fill={C.panel} />
    <text x="36" y="27" textAnchor="middle" fontSize="12" fontWeight="800" fill={C.text} fontFamily="monospace">37</text>
    <text x="60" y="27" textAnchor="middle" fontSize="10" fill="#8a9bbd">→</text>
    <rect x="72" y="16" width="26" height="13" rx="2" fill="#166534" />
    <text x="85" y="26" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ecfdf5" fontFamily="monospace">50</text>
    {[
      [26, 1, '#b45309'],
      [48, 2, '#b45309'],
      [72, 10, '#94a3b8'],
    ].map(([x, v, c]) => (
      <g key={v}>
        <circle cx={x as number} cy="56" r="10" fill={c as string} />
        <text x={x as number} y="60" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0b1530" fontFamily="monospace">
          {v}
        </text>
      </g>
    ))}
    <text x="96" y="60" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.amber} fontFamily="monospace">13</text>
  </>,
);
