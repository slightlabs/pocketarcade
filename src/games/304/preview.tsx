import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="0" y="0" width="120" height="80" fill="#3b1d12" />
    <rect x="10" y="10" width="24" height="33" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
    <rect x="40" y="18" width="24" height="33" rx="3" fill="#f8fafc" />
    <text x="44" y="29" fontSize="9" fontWeight="800" fill="#0f172a">J</text>
    <text x="49" y="45" fontSize="13" fill="#0f172a">{'♣︎'}</text>
    <rect x="70" y="26" width="24" height="33" rx="3" fill="#f8fafc" />
    <text x="74" y="37" fontSize="9" fontWeight="800" fill="#dc2626">9</text>
    <text x="79" y="53" fontSize="13" fill="#dc2626">{'♦︎'}</text>
    <text x="60" y="74" fontSize="12" fontWeight="800" fill={C.amber} textAnchor="middle" fontFamily="monospace">304</text>
  </>,
);
