import { svg } from '../../registry/draw';

export default svg(
  <>
    {[0, 1, 2, 3].map((i) => (
      <rect key={`s${i}`} x={14 + i * 26} y="10" width="22" height="30" rx="3" fill="none" stroke="rgba(148,163,184,0.5)" />
    ))}
    <rect x="14" y="10" width="22" height="30" rx="3" fill="#f8fafc" />
    <text x="17" y="20" fontSize="8" fill="#dc2626" fontWeight="800">
      Q
    </text>
    {[0, 1, 2].map((c) =>
      [0, 1, 2].map((r) => (
        <g key={`t${c}${r}`}>
          <rect x={30 + c * 26} y={48 + r * 10} width="22" height="30" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.5" />
          <text x={33 + c * 26} y={56 + r * 10} fontSize="7" fill={(c + r) % 2 ? '#dc2626' : '#0f172a'} fontWeight="800">
            {['9', '8', '7', '6', '5'][c + r]}
          </text>
        </g>
      )),
    )}
  </>,
);
