import { C, svg } from '../../registry/draw';

export default svg(
  <>
    {[0, 1, 2].map((r) =>
      [0, 1, 2, 3, 4, 5].map((c) => (
        <rect key={`${r}-${c}`} x={8 + c * 18} y={8 + r * 9} width="15" height="6" fill={[C.red, C.amber, C.cyan][r]} />
      )),
    )}
    <circle cx="70" cy="50" r="3" fill={C.text} />
    <rect x="48" y="68" width="26" height="4" fill={C.cyan} />
  </>,
);
