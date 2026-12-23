import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="0" y="0" width="120" height="80" fill="#1c1426" />
    <ellipse cx="60" cy="26" rx="14" ry="17" fill="#7e22ce" />
    <rect x="53" y="20" width="4" height="3" fill="#fde047" />
    <rect x="63" y="20" width="4" height="3" fill="#fde047" />
    <rect x="44" y="2" width="32" height="8" rx="4" fill="#0c0a12" />
    <text x="60" y="8.5" fontSize="6" textAnchor="middle" fill="#f87171" fontWeight="800">⚔ 8</text>
    <g transform="translate(22 48) rotate(-10)">
      <rect width="24" height="34" rx="3" fill="#7f1d1d" stroke="#f87171" />
    </g>
    <g transform="translate(48 46)">
      <rect width="24" height="34" rx="3" fill="#1e3a8a" stroke="#60a5fa" />
    </g>
    <g transform="translate(74 48) rotate(10)">
      <rect width="24" height="34" rx="3" fill="#713f12" stroke="#facc15" />
    </g>
    <circle cx="104" cy="40" r="7" fill="#f59e0b" />
  </>,
);
