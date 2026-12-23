import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect x="28" y="8" width="64" height="64" rx="4" fill="#0f5132" />
    {[
      [3, 3, 2], [3, 4, 1], [4, 3, 1], [4, 4, 1], [2, 4, 1], [4, 5, 2], [5, 3, 2], [2, 2, 2],
    ].map(([r, c, s]) => (
      <circle key={`${r}${c}`} cx={32 + c! * 8} cy={12 + r! * 8} r="3.4" fill={s === 1 ? '#111827' : '#f8fafc'} stroke="#64748b" strokeWidth="0.6" />
    ))}
  </>,
);
