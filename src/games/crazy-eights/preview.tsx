import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="30" y="20" width="26" height="36" rx="3" fill="#1e3a8a" stroke="#0f766e" />
    <rect x="64" y="20" width="26" height="36" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
    <text x="68" y="31" fontSize="10" fill="#dc2626" fontWeight="800">
      8
    </text>
    <text x="77" y="49" fontSize="13" textAnchor="middle" fill="#dc2626">
      ♥
    </text>
    <circle cx="98" cy="38" r="8" fill="rgba(2,6,23,0.75)" />
    <text x="98" y="42" fontSize="10" textAnchor="middle" fill="#e2e8f0">
      ♣
    </text>
  </>,
);
