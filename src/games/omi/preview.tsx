import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="0" y="0" width="120" height="80" fill="#0f3d3a" />
    <rect x="47" y="6" width="26" height="22" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
    <rect x="10" y="29" width="22" height="26" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
    <rect x="88" y="29" width="22" height="26" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
    <rect x="36" y="44" width="24" height="33" rx="3" fill="#f8fafc" />
    <text x="40" y="55" fontSize="9" fontWeight="800" fill="#dc2626">A</text>
    <text x="45" y="71" fontSize="13" fill="#dc2626">{'♥︎'}</text>
    <rect x="62" y="40" width="24" height="33" rx="3" fill="#f8fafc" stroke={C.amber} strokeWidth="1.5" />
    <text x="66" y="51" fontSize="9" fontWeight="800" fill="#0f172a">J</text>
    <text x="71" y="67" fontSize="13" fill="#0f172a">{'♠︎'}</text>
  </>,
);
