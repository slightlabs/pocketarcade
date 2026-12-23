import { svg } from '../../registry/draw';

const X = (x: number, y: number, s: number, w: number, k: string) => (
  <path key={k} d={`M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`} stroke="#fb7185" strokeWidth={w} strokeLinecap="round" />
);
const O = (x: number, y: number, s: number, w: number, k: string) => <circle key={k} cx={x} cy={y} r={s} fill="none" stroke="#2dd4bf" strokeWidth={w} />;

export default svg(
  <>
    {[0, 1, 2].flatMap((r) =>
      [0, 1, 2].map((c) => <rect key={`b${r}${c}`} x={30 + c * 23} y={14 + r * 23} width="21" height="21" rx="3" fill={r === 1 && c === 2 ? '#3b3418' : '#16264d'} stroke={r === 1 && c === 2 ? '#fbbf24' : 'none'} />),
    )}
    {X(40, 24, 6, 3, 'x1')}
    {O(63, 47, 6, 3, 'o1')}
    {X(86, 70, 6, 3, 'x2')}
    {X(41, 70, 2.5, 1.5, 'x3')}
    {O(70, 22, 2.5, 1.2, 'o2')}
    {X(78, 50, 2.5, 1.5, 'x4')}
    {O(92, 44, 2.5, 1.2, 'o3')}
  </>,
);
