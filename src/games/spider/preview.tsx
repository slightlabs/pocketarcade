import { svg } from '../../registry/draw';

const cols = [0, 1, 2, 3, 4];

export default svg(
  <>
    {cols.map((c) => (
      <g key={`c${c}`}>
        {[0, 1, 2].map((r) => (
          <rect key={`b${c}${r}`} x={22 + c * 18} y={14 + r * 5} width="15" height="21" rx="2" fill="#1e3a8a" stroke="#0f766e" strokeWidth="0.6" />
        ))}
        {[0, 1].map((r) => (
          <g key={`f${c}${r}`}>
            <rect x={22 + c * 18} y={29 + r * 12 + c * 3} width="15" height="21" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.5" />
            <text x={24 + c * 18} y={36 + r * 12 + c * 3} fontSize="6" fill="#0f172a" fontWeight="800">
              {['K', 'Q', 'J', '10', '9', '8'][c + r]}
            </text>
          </g>
        ))}
      </g>
    ))}
  </>,
);
