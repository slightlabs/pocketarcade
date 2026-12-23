import { svg } from '../../registry/draw';

const C = 18;
const X0 = 37;
const Y0 = 21;
// 3×3 grid: clue row and column, then a 2×2 block of digits.
const cells: [number, number, string][] = [
  [1, 1, '7'],
  [1, 2, '9'],
  [2, 1, '1'],
  [2, 2, '3'],
];

export default svg(
  <>
    <rect x={X0} y={Y0} width={C * 3} height={C * 3} fill="#1e293b" />
    {cells.map(([r, c, d]) => (
      <g key={`${r}${c}`}>
        <rect x={X0 + c * C} y={Y0 + r * C} width={C} height={C} fill="#f8fafc" stroke="#334155" strokeWidth="0.6" />
        <text x={X0 + c * C + C / 2} y={Y0 + r * C + C * 0.72} fontSize="12" textAnchor="middle" fill="#1e3a8a" fontWeight="700">
          {d}
        </text>
      </g>
    ))}
    {[
      [0, 1, '8', false],
      [0, 2, '12', false],
      [1, 0, '16', true],
      [2, 0, '4', true],
    ].map(([r, c, t, across]) => (
      <g key={`k${r}${c}`}>
        <line x1={X0 + Number(c) * C} y1={Y0 + Number(r) * C} x2={X0 + (Number(c) + 1) * C} y2={Y0 + (Number(r) + 1) * C} stroke="#475569" strokeWidth="0.6" />
        <text x={X0 + Number(c) * C + (across ? C - 2 : 2)} y={Y0 + Number(r) * C + (across ? 6 : C - 3)} fontSize="5.5" textAnchor={across ? 'end' : 'start'} fill="#e2e8f0" fontFamily="monospace">
          {t}
        </text>
      </g>
    ))}
  </>,
);
