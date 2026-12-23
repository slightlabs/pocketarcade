import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect width="120" height="80" fill="#030712" />
    <circle cx="30" cy="30" r="40" fill="#7c3aed" opacity="0.18" />
    <circle cx="90" cy="60" r="40" fill="#0e7490" opacity="0.2" />
    <path d="M24 56L60 24L98 50" stroke="#38bdf8" strokeDasharray="3 3" fill="none" />
    <circle cx="24" cy="56" r="7" fill="#65a30d" />
    <circle cx="60" cy="24" r="9" fill="#f59e0b" />
    <ellipse cx="60" cy="24" rx="15" ry="4" fill="none" stroke="#fde68a" transform="rotate(-20 60 24)" />
    <circle cx="98" cy="50" r="7" fill="#8b5cf6" />
    <path d="M50 44l10-4-6 9z" fill="#cbd5e1" />
    <text x="8" y="74" fontSize="9" fill="#fde047" fontWeight="900">⌬ 48,200</text>
  </>,
);
