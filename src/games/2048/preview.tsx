import { C, svg } from '../../registry/draw';

export default svg(
  <>
    {[0, 1, 2, 3].map((r) =>
      [0, 1, 2, 3].map((c) => (
        <rect key={`${r}-${c}`} x={30 + c * 15} y={12 + r * 15} width="13" height="13" rx="2.5" fill={C.panel} />
      )),
    )}
    <rect x="30" y="12" width="13" height="13" rx="2.5" fill="#1e3a6e" />
    <text x="36.5" y="22" fontSize="8" fontWeight="700" fill={C.text} textAnchor="middle" fontFamily="monospace">2</text>
    <rect x="45" y="27" width="13" height="13" rx="2.5" fill="#2b5a9e" />
    <text x="51.5" y="37" fontSize="8" fontWeight="700" fill={C.text} textAnchor="middle" fontFamily="monospace">4</text>
    <rect x="60" y="42" width="13" height="13" rx="2.5" fill="#0f766e" />
    <text x="66.5" y="52" fontSize="8" fontWeight="700" fill={C.text} textAnchor="middle" fontFamily="monospace">8</text>
    <rect x="75" y="57" width="13" height="13" rx="2.5" fill="#14b8a6" />
    <text x="81.5" y="67" fontSize="8" fontWeight="700" fill="#062a26" textAnchor="middle" fontFamily="monospace">16</text>
  </>,
);
