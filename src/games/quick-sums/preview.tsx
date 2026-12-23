import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="14" y="8" width="70" height="5" rx="2.5" fill={C.panel} />
    <rect x="14" y="8" width="46" height="5" rx="2.5" fill={C.cyan} />
    <text x="104" y="14" textAnchor="end" fontSize="8" fontWeight="700" fill={C.text} fontFamily="monospace">42s</text>
    <text x="48" y="40" textAnchor="middle" fontSize="16" fontWeight="800" fill={C.text} fontFamily="monospace">7×8=</text>
    <rect x="76" y="26" width="30" height="20" rx="4" fill="#101c3a" />
    <text x="91" y="41" textAnchor="middle" fontSize="14" fontWeight="800" fill={C.amber} fontFamily="monospace">56</text>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <rect key={i} x={24 + (i % 3) * 25} y={53 + Math.floor(i / 3) * 12} width="22" height="10" rx="2" fill={C.panel} />
    ))}
  </>,
);
