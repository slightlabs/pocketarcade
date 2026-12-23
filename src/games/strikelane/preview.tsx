import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect width="120" height="80" fill="#1e1b4b" />
    <path d="M50 14H70L104 80H16Z" fill="#d6a86b" />
    <path d="M50 14H70L72 22H48Z" fill="#fff" opacity="0.15" />
    <g fill="#f8fafc">
      <ellipse cx="60" cy="18" rx="2" ry="4" />
      <ellipse cx="56" cy="16" rx="2" ry="4" />
      <ellipse cx="64" cy="16" rx="2" ry="4" />
      <ellipse cx="52" cy="14" rx="2" ry="4" />
      <ellipse cx="68" cy="14" rx="2" ry="4" />
    </g>
    <circle cx="54" cy="64" r="9" fill="#2563eb" />
    <circle cx="51" cy="61" r="1.4" fill="#0f172a" />
    <circle cx="55" cy="60" r="1.4" fill="#0f172a" />
    <text x="60" y="9" fontSize="7" fill="#f472b6" fontWeight="900" textAnchor="middle">STRIKE</text>
  </>,
);
