import { C, svg } from '../../registry/draw';

export default svg(
  <>
    {Array.from({ length: 16 }, (_, i) => (
      <rect
        key={i}
        x={34 + (i % 4) * 14}
        y={12 + Math.floor(i / 4) * 14}
        width="12"
        height="12"
        rx="2.5"
        fill={[1, 6, 11].includes(i) ? C.cyan : i === 14 ? '#5eead4' : C.panel}
      />
    ))}
    {[0, 1, 2, 3].map((k) => (
      <circle key={k} cx={48 + k * 8} cy="74" r="2" fill={k < 3 ? C.cyan : '#2a3757'} />
    ))}
  </>,
);
