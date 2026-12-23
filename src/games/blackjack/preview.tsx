import { svg } from '../../registry/draw';

export default svg(
  <>
    <g transform="rotate(-8 50 44)">
      <rect x="34" y="22" width="28" height="40" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
      <text x="38" y="34" fontSize="11" fill="#0f172a" fontWeight="800">
        A
      </text>
      <text x="48" y="54" fontSize="14" textAnchor="middle" fill="#0f172a">
        ♠
      </text>
    </g>
    <g transform="rotate(8 70 44)">
      <rect x="58" y="22" width="28" height="40" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
      <text x="62" y="34" fontSize="11" fill="#dc2626" fontWeight="800">
        K
      </text>
      <text x="72" y="54" fontSize="14" textAnchor="middle" fill="#dc2626">
        ♥
      </text>
    </g>
    <circle cx="96" cy="64" r="9" fill="#b91c1c" stroke="#fef3c7" strokeWidth="1.5" strokeDasharray="3 2" />
  </>,
);
