import { svg } from '../../registry/draw';

const pip = (x: number, y: number, k: number) => <circle key={k} cx={x} cy={y} r="1.5" fill="#111827" />;
const tile = (x: number, y: number, h: boolean, pips: [number, number][], key: string) => (
  <g key={key}>
    <rect x={x} y={y} width={h ? 24 : 12} height={h ? 12 : 24} rx="2" fill="#f8f5ec" stroke="#a8a29e" strokeWidth="0.6" />
    {h ? <line x1={x + 12} y1={y + 2} x2={x + 12} y2={y + 10} stroke="#a8a29e" strokeWidth="0.6" /> : <line x1={x + 2} y1={y + 12} x2={x + 10} y2={y + 12} stroke="#a8a29e" strokeWidth="0.6" />}
    {pips.map(([px, py], k) => pip(x + px, y + py, k))}
  </g>
);

export default svg(
  <>
    <rect x="10" y="10" width="108" height="76" rx="8" fill="#14532d" />
    {tile(18, 30, true, [[6, 6], [16, 3], [20, 9]], 'a')}
    {tile(42, 24, false, [[3, 3], [9, 3], [3, 9], [9, 9], [6, 6], [3, 15], [9, 15], [3, 21], [9, 21], [6, 18]], 'b')}
    {tile(54, 30, true, [[3, 3], [9, 9], [15, 3], [21, 9], [15, 9], [21, 3]], 'c')}
    {tile(78, 30, true, [[3, 3], [9, 9], [6, 6], [18, 6]], 'd')}
    {tile(30, 58, false, [[6, 6], [3, 15], [9, 21]], 'e')}
    {tile(50, 58, false, [[3, 3], [9, 9], [3, 15], [9, 15], [3, 21], [9, 21]], 'f')}
    {tile(70, 58, false, [[6, 6], [6, 18]], 'g')}
  </>,
);
