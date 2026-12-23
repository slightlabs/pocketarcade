import { svg } from '../../registry/draw';

const D = 20;
const X0 = 34;
const Y0 = 18;
const seg = (r1: number, c1: number, r2: number, c2: number, color: string, k: string) => (
  <line key={k} x1={X0 + c1 * D} y1={Y0 + r1 * D} x2={X0 + c2 * D} y2={Y0 + r2 * D} stroke={color} strokeWidth="3" strokeLinecap="round" />
);

export default svg(
  <>
    <rect x={X0 + 2} y={Y0 + 2} width={D - 4} height={D - 4} fill="rgba(251,113,133,0.3)" />
    <rect x={X0 + D + 2} y={Y0 + D + 2} width={D - 4} height={D - 4} fill="rgba(45,212,191,0.3)" />
    {seg(0, 0, 0, 1, '#fb7185', 'a')}
    {seg(1, 0, 1, 1, '#2dd4bf', 'b')}
    {seg(0, 0, 1, 0, '#fb7185', 'c')}
    {seg(0, 1, 1, 1, '#fb7185', 'd')}
    {seg(1, 1, 1, 2, '#2dd4bf', 'e')}
    {seg(2, 1, 2, 2, '#fb7185', 'f')}
    {seg(1, 1, 2, 1, '#2dd4bf', 'g')}
    {seg(1, 2, 2, 2, '#2dd4bf', 'h')}
    {seg(0, 2, 0, 3, '#fb7185', 'i')}
    {seg(2, 3, 3, 3, '#2dd4bf', 'j')}
    {Array.from({ length: 16 }, (_, i) => (
      <circle key={i} cx={X0 + (i % 4) * D} cy={Y0 + Math.floor(i / 4) * D} r="2.6" fill="#e6edf7" />
    ))}
  </>,
);
