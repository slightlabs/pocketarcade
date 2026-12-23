import { C, svg } from '../../registry/draw';

const gem = (x: number, y: number, fill: string) => (
  <path d={`M${x - 3} ${y - 4} h6 l3 3 l-6 7 l-6 -7 z`} fill={fill} />
);

export default svg(
  <>
    {[0, 1, 2, 3, 4].map((r) =>
      [0, 1, 2, 3, 4].map((c) => (
        <rect key={`${r}-${c}`} x={35 + c * 10.5} y={14 + r * 10.5} width="9" height="9" rx="1.5" fill={C.panel} />
      )),
    )}
    {gem(39.5, 19, '#2b5a9e')}
    {gem(50, 29.5, C.teal)}
    {gem(81.5, 50.5, C.amber)}
    {gem(60.5, 61, C.cyan)}
    <path d="M67 37 l3 -2 l4 0.5 l2 3 l-1 4 l-4 1.5 l-3 -1 z" fill="#7b8498" />
    <path d="M45.5 49 l3 -2 l4 0.5 l2 3 l-1 4 l-4 1.5 l-3 -1 z" fill="#7b8498" />
  </>,
);
