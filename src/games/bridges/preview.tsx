import { svg } from '../../registry/draw';

const isl = (x: number, y: number, n: number, k: string) => (
  <g key={k}>
    <circle cx={x} cy={y} r="8" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.5" />
    <text x={x} y={y + 3.5} fontSize="10" textAnchor="middle" fill="#e6edf7" fontWeight="800">
      {n}
    </text>
  </g>
);

export default svg(
  <>
    <line x1="40" y1="24" x2="88" y2="24" stroke="#cbd5e1" strokeWidth="2" />
    <line x1="40" y1="21" x2="40" y2="72" stroke="#cbd5e1" strokeWidth="2" transform="translate(-3 0)" />
    <line x1="40" y1="21" x2="40" y2="72" stroke="#cbd5e1" strokeWidth="2" transform="translate(3 0)" />
    <line x1="40" y1="72" x2="72" y2="72" stroke="#cbd5e1" strokeWidth="2" />
    <line x1="88" y1="24" x2="88" y2="50" stroke="#cbd5e1" strokeWidth="2" />
    {isl(40, 24, 3, 'a')}
    {isl(88, 24, 2, 'b')}
    {isl(40, 72, 3, 'c')}
    {isl(72, 72, 1, 'd')}
    {isl(88, 50, 1, 'e')}
  </>,
);
