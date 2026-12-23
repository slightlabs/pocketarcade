import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect width="120" height="80" fill="#2b1d14" />
    {Array.from({ length: 48 }, (_, i) => {
      const c = i % 8;
      const r = Math.floor(i / 8);
      const up = (c + r) % 4 < 2;
      return <rect key={i} x={20 + c * 10} y={10 + r * 10} width={up ? 6 : 10} height={up ? 10 : 6} transform={up ? 'translate(2 0)' : 'translate(0 2)'} fill={up ? '#b91c1c' : '#f5ecd7'} />;
    })}
  </>,
);
