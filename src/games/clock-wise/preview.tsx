import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <circle cx="42" cy="40" r="28" fill="#f1f5f9" stroke={C.cyan} strokeWidth="3" />
    {[0, 1, 2, 3].map((k) => (
      <circle key={k} cx={42 + Math.sin((k * Math.PI) / 2) * 22} cy={40 - Math.cos((k * Math.PI) / 2) * 22} r="1.8" fill="#334155" />
    ))}
    <path d="M42 40L33 31" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
    <path d="M42 40L42 18" stroke="#0d9488" strokeWidth="2.5" strokeLinecap="round" />
    <rect x="80" y="18" width="30" height="14" rx="3" fill={C.panel} />
    <rect x="80" y="36" width="30" height="14" rx="3" fill="#14532d" stroke="#4ade80" />
    <rect x="80" y="54" width="30" height="14" rx="3" fill={C.panel} />
    <text x="95" y="46" textAnchor="middle" fontSize="8" fontWeight="800" fill={C.text} fontFamily="monospace">10:00</text>
  </>,
);
