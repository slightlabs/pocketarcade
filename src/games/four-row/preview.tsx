import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="22" y="10" width="76" height="66" rx="6" fill="#1d3d8f" />
    {[0, 1, 2, 3, 4, 5, 6].flatMap((c) =>
      [0, 1, 2, 3, 4, 5].map((r) => {
        const gold = (r === 5 && c < 4) || (r === 4 && c === 2);
        const teal = (r === 4 && (c === 0 || c === 1 || c === 3)) || (r === 3 && c === 1);
        return <circle key={`${c}${r}`} cx={28.5 + c * 10.5} cy={16 + r * 10.5} r="4.2" fill={gold ? '#fbbf24' : teal ? '#2dd4bf' : '#0b1530'} />;
      }),
    )}
  </>,
);
