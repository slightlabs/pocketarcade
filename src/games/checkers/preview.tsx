import { svg } from '../../registry/draw';

export default svg(
  <>
    {Array.from({ length: 64 }, (_, i) => {
      const r = Math.floor(i / 8);
      const c = i % 8;
      return <rect key={i} x={28 + c * 8} y={8 + r * 8} width="8" height="8" fill={(r + c) % 2 ? '#8b5a2b' : '#ead7b0'} />;
    })}
    {[
      [0, 1, 0], [0, 5, 0], [1, 2, 0], [2, 3, 0], [5, 0, 1], [5, 4, 1], [6, 1, 1], [7, 6, 1], [3, 4, 1],
    ].map(([r, c, red]) => (
      <circle key={`p${r}${c}`} cx={32 + c! * 8} cy={12 + r! * 8} r="3.2" fill={red ? '#dc2626' : '#f1f5f9'} stroke={red ? '#7f1d1d' : '#64748b'} strokeWidth="0.6" />
    ))}
  </>,
);
