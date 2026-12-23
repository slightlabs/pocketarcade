import { svg } from '../../registry/draw';

// A small heart, half painted.
const ROWS = ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];

export default svg(
  <>
    {ROWS.flatMap((row, r) =>
      [...row].map((ch, c) => {
        const filled = c < 4;
        return (
          <g key={`p${r}-${c}`}>
            <rect x={36 + c * 8} y={22 + r * 8} width="8" height="8" fill={filled ? (ch === 'R' ? '#e11d48' : '#fdf2f8') : '#ffffff'} stroke="#cbd5e1" strokeWidth="0.4" />
            {!filled && (
              <text x={40 + c * 8} y={28.5 + r * 8} fontSize="5" textAnchor="middle" fill="#64748b">
                {ch === 'R' ? 2 : 1}
              </text>
            )}
          </g>
        );
      }),
    )}
    <circle cx="104" cy="34" r="6" fill="#fdf2f8" />
    <circle cx="104" cy="52" r="6" fill="#e11d48" stroke="#fbbf24" strokeWidth="2" />
  </>,
);
