import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'deep-signal',
  category: 'strategy',
  long: true,
  title: 'Deep Signal',
  description: 'Hunt submarines you never see. Each sonar answer, near, far or nothing, rules out part of the sea; cross the answers of two ships to corner the target before it slips away or shoots.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a ship, a square to sail, then Listen or Charge; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0e4460" />
      <path d="M0 20h120M0 40h120M0 60h120M20 0v80M40 0v80M60 0v80M80 0v80M100 0v80" stroke="#062838" />
      <g fill="none" stroke="#7dd3fc" strokeWidth="2"><circle cx="30" cy="56" r="16" /><circle cx="30" cy="56" r="30" opacity=".6" /><circle cx="30" cy="56" r="44" opacity=".3" /></g>
      <path d="M18 53h24l-4 9H22z" fill="#e2e8f0" />
      <rect x="26" y="46" width="8" height="7" fill="#38bdf8" />
      <g fill="#f87171" opacity=".8"><rect x="62" y="22" width="16" height="16" rx="2" /><rect x="82" y="22" width="16" height="16" rx="2" /></g>
      <ellipse cx="82" cy="31" rx="17" ry="6" fill="#0f172a" />
      <path d="M78 18h7v9h-7z" fill="#0f172a" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
