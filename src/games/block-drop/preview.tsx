import { C, svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="14" y="8" width="92" height="64" rx="5" fill="#081129" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((r) =>
      [0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => (
        <rect key={`${r}-${c}`} x={17 + c * 10} y={11 + r * 8} width="8" height="6" rx="1" fill={(r + c) % 2 ? '#0e1a3a' : '#101d40'} />
      )),
    )}
    <rect x="27" y="27" width="10" height="6" rx="1" fill="#22d3ee" />
    <rect x="37" y="27" width="10" height="6" rx="1" fill="#22d3ee" />
    <rect x="47" y="27" width="10" height="6" rx="1" fill="#22d3ee" />
    <rect x="37" y="19" width="10" height="6" rx="1" fill="#22d3ee" />
    <rect x="67" y="43" width="10" height="6" rx="1" fill="#fbbf24" />
    <rect x="77" y="43" width="10" height="6" rx="1" fill="#fbbf24" />
    <rect x="77" y="35" width="10" height="6" rx="1" fill="#a78bfa" opacity="0.45" />
    <rect x="87" y="51" width="10" height="6" rx="1" fill="#4ade80" opacity="0.45" />
    <rect x="92" y="8" width="16" height="30" rx="4" fill={C.panel} />
    <rect x="96" y="14" width="8" height="5" rx="1" fill="#f87171" />
    <rect x="104" y="14" width="8" height="5" rx="1" fill="#f87171" />
    <rect x="96" y="21" width="8" height="5" rx="1" fill="#f87171" />
    <rect x="104" y="21" width="8" height="5" rx="1" fill="#f87171" />
  </>,
);
