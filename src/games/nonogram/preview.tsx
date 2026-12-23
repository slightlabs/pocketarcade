import { svg } from '../../registry/draw';

// A small heart, as a solved 5×5 nonogram.
const HEART = [0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0];

export default svg(
  <>
    <rect x="44" y="26" width="60" height="60" fill="#e8edf6" />
    {HEART.map((v, i) => (v ? <rect key={i} x={44 + (i % 5) * 12 + 1} y={26 + Math.floor(i / 5) * 12 + 1} width="10" height="10" fill="#0f766e" /> : null))}
    {['1 1', '5', '5', '3', '1'].map((t, r) => (
      <text key={`r${r}`} x="40" y={35 + r * 12} fontSize="8" textAnchor="end" fill="#e6edf7" fontFamily="monospace">
        {t}
      </text>
    ))}
    {['2', '4', '4', '4', '2'].map((t, c) => (
      <text key={`c${c}`} x={50 + c * 12} y="21" fontSize="8" textAnchor="middle" fill="#e6edf7" fontFamily="monospace">
        {t}
      </text>
    ))}
  </>,
);
