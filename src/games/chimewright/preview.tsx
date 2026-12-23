import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect width="120" height="80" fill="#1b1440" />
    {[0, 1, 2, 3, 4].map((i) => (
      <path key={i} d={`M${12 + i * 24} 0V80`} stroke="#3b2f75" strokeWidth="1" />
    ))}
    <path d="M50 22L70 36" stroke="#fcd34d" strokeWidth="5" strokeLinecap="round" />
    <path d="M94 40L74 54" stroke="#fcd34d" strokeWidth="5" strokeLinecap="round" />
    <rect x="14" y="30" width="20" height="8" rx="4" fill="#f472b6" />
    <rect x="62" y="64" width="20" height="8" rx="4" fill="#34d399" />
    <rect x="86" y="22" width="20" height="8" rx="4" fill="#60a5fa" />
    <circle cx="24" cy="22" r="6" fill="#f8fafc" />
    <circle cx="72" cy="56" r="6" fill="#f8fafc" />
    <circle cx="52" cy="12" r="6" fill="#f8fafc" />
    <text x="36" y="30" fontSize="14" fill="#f9a8d4">♪</text>
    <text x="90" y="70" fontSize="16" fill="#6ee7b7">♫</text>
  </>,
);
