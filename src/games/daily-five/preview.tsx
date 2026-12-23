import { svg } from '../../registry/draw';

export default svg(
  <>
    {[0, 1, 2].map((r) =>
      [0, 1, 2, 3, 4].map((i) => {
        const fill = r === 2 ? '#0f9f8f' : (r === 0 && i === 1) || (r === 1 && (i === 0 || i === 3)) ? '#d4a017' : r === 1 && i === 2 ? '#0f9f8f' : '#1e2b4d';
        return <rect key={`${r}${i}`} x={22 + i * 16} y={10 + r * 21} width="13" height="17" rx="2" fill={fill} />;
      }),
    )}
  </>,
);
