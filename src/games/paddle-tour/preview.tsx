import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="46" y="8" width="28" height="4" fill={C.amber} />
    {[4, 24, 44, 64, 84, 104].map((x) => (
      <rect key={x} x={x} y="39" width="10" height="2" fill={C.panel} />
    ))}
    <circle cx="78" cy="30" r="3" fill={C.text} />
    <rect x="40" y="68" width="28" height="4" fill={C.cyan} />
  </>,
);
