import { svg } from '../../registry/draw';

export default svg(
  <>
    <rect width="120" height="80" fill="#1a1426" />
    <path d="M10 28V18a50 14 0 0 1 100 0v10z" fill="#2a2140" />
    <rect x="10" y="16" width="100" height="3" fill="#4a3726" />
    {[22, 46, 70, 94].map((x) => (
      <path key={x} d={`M${x - 4} 19q-1 8-6 12h20q-5-4-6-12z`} fill="#eab308" />
    ))}
    <path d="M22 40L46 50L70 60L94 70" stroke="#ef4444" strokeWidth="2.5" fill="none" />
    <path d="M94 40L70 50L46 60L22 70" stroke="#3b82f6" strokeWidth="2.5" fill="none" />
  </>,
);
