import { svg } from '../../registry/draw';

export default svg(
  <>
    {Array.from({ length: 64 }, (_, i) => {
      const r = Math.floor(i / 8);
      const c = i % 8;
      return <rect key={i} x={28 + c * 8} y={8 + r * 8} width="8" height="8" fill={(r + c) % 2 ? '#7a9a5c' : '#e9edd0'} />;
    })}
    <text x="47" y="46" fontSize="17" textAnchor="middle" fill="#fff" stroke="#1f2937" strokeWidth="0.8">♞︎</text>
    <text x="74" y="38" fontSize="17" textAnchor="middle" fill="#111827" stroke="#e5e7eb" strokeWidth="0.8">♛︎</text>
    <text x="62" y="70" fontSize="15" textAnchor="middle" fill="#fff" stroke="#1f2937" strokeWidth="0.8">♚︎</text>
  </>,
);
