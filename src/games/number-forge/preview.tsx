import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="30" y="6" width="60" height="22" rx="5" fill={C.panel} />
    <text x="60" y="22" textAnchor="middle" fontSize="15" fontWeight="800" fill={C.amber} fontFamily="monospace">347</text>
    {[25, 7, 3, 8, 50, 2].map((n, i) => (
      <g key={i}>
        <rect x={22 + (i % 3) * 27} y={34 + Math.floor(i / 3) * 21} width="23" height="17" rx="3" fill={i === 1 ? '#134e4a' : C.panel} stroke={i === 1 ? C.cyan : 'none'} />
        <text x={33.5 + (i % 3) * 27} y={46.5 + Math.floor(i / 3) * 21} textAnchor="middle" fontSize="10" fontWeight="700" fill={C.text} fontFamily="monospace">{n}</text>
      </g>
    ))}
  </>,
);
