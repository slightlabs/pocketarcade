import { svg } from '../../registry/draw';

export default svg(
  <>
    <path d="M34 6V76M86 6V76" stroke="#26375f" strokeWidth="3" />
    {['COLD', 'CORD', 'WORD', 'WARM'].map((w, r) => (
      <g key={w}>
        {[...w].map((c, i) => (
          <g key={i}>
            <rect x={40 + i * 11} y={6 + r * 18} width="9" height="14" rx="2" fill={r === 0 ? '#1f3f7a' : r === 3 ? '#5b3d0b' : '#1a2a52'} />
            <text x={44.5 + i * 11} y={16.5 + r * 18} fontSize="9" fontWeight="800" fill={r === 3 ? '#fde68a' : '#e6edf7'} textAnchor="middle" fontFamily="sans-serif">
              {c}
            </text>
          </g>
        ))}
      </g>
    ))}
  </>,
);
