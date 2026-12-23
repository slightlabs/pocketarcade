import { svg } from '../../registry/draw';

const pic = (y: number, star: string, k: string) => (
  <g key={k}>
    <rect x="26" y={y} width="76" height="34" rx="4" fill="#bae6fd" />
    <path d={`M26 ${y + 24} Q60 ${y + 16} 102 ${y + 25} V${y + 34} H26 Z`} fill="#4ade80" />
    <circle cx="44" cy={y + 14} r="6" fill="#ef4444" />
    <polygon points={`80,${y + 6} 83,${y + 13} 90,${y + 13} 84,${y + 17} 86,${y + 24} 80,${y + 20} 74,${y + 24} 76,${y + 17} 70,${y + 13} 77,${y + 13}`} fill={star} />
  </g>
);

export default svg(
  <>
    {pic(10, '#facc15', 'a')}
    {pic(52, '#8b5cf6', 'b')}
    <circle cx="80" cy="67" r="12" fill="none" stroke="#16a34a" strokeWidth="2.5" />
  </>,
);
