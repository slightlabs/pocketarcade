import { svg } from '../../registry/draw';

const tri = (x: number, top: boolean, fill: string) => <polygon key={`${x}${top}`} points={top ? `${x},6 ${x + 8},6 ${x + 4},38` : `${x},90 ${x + 8},90 ${x + 4},58`} fill={fill} />;

export default svg(
  <>
    <rect x="22" y="2" width="84" height="92" rx="4" fill="#5b3a1e" />
    <rect x="26" y="6" width="34" height="84" fill="#1f4a3a" />
    <rect x="68" y="6" width="34" height="84" fill="#1f4a3a" />
    {[26, 34, 42, 50].map((x, k) => tri(x, true, k % 2 ? '#e7d3a8' : '#b45309'))}
    {[26, 34, 42, 50].map((x, k) => tri(x, false, k % 2 ? '#b45309' : '#e7d3a8'))}
    {[68, 76, 84, 92].map((x, k) => tri(x, true, k % 2 ? '#e7d3a8' : '#b45309'))}
    {[68, 76, 84, 92].map((x, k) => tri(x, false, k % 2 ? '#b45309' : '#e7d3a8'))}
    {[86, 80, 74].map((y) => <circle key={`w${y}`} cx="96" cy={y} r="3.6" fill="#f1f5f9" stroke="#64748b" strokeWidth="0.7" />)}
    {[10, 16].map((y) => <circle key={`b${y}`} cx="30" cy={y} r="3.6" fill="#1f2937" stroke="#94a3b8" strokeWidth="0.7" />)}
    {[86, 80].map((y) => <circle key={`b2${y}`} cx="54" cy={y} r="3.6" fill="#1f2937" stroke="#94a3b8" strokeWidth="0.7" />)}
    <rect x="70" y="40" width="12" height="12" rx="2.5" fill="#f8fafc" />
    <rect x="86" y="44" width="12" height="12" rx="2.5" fill="#f8fafc" />
    <circle cx="76" cy="46" r="1.4" fill="#0f172a" />
    <circle cx="89" cy="47" r="1.3" fill="#0f172a" />
    <circle cx="95" cy="53" r="1.3" fill="#0f172a" />
  </>,
);
