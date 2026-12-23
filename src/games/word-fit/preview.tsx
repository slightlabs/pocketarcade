import { svg } from '../../registry/draw';

export default svg(
  <>
    {[
      [2, 1], [2, 2], [2, 3], [2, 4], [2, 5],
      [0, 2], [1, 2], [3, 2],
      [1, 5], [3, 5], [4, 5],
      [4, 4], [4, 6],
    ].map(([r, c]) => (
      <rect key={`${r}${c}`} x={22 + c! * 11} y={8 + r! * 13} width="10" height="12" fill={r === 2 ? '#e8edf7' : '#fde68a'} />
    ))}
    <text x="60" y="76" fontSize="9" fontWeight="700" fill="#2dd4bf" textAnchor="middle" fontFamily="monospace">
      CLAY · OPEN · RATS
    </text>
  </>,
);
