import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'starfall-pinball',
  category: 'arcade',
  title: 'Starfall Pinball',
  description: 'A neon space pinball table with pop bumpers, slingshots, drop targets, rollover lanes, a score multiplier, multiball and jackpots. Three balls, extra balls to earn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold and release to launch; tap the left or right half for each flipper',
    keyboard: 'Left/Right flippers, Space or Down to launch',
  },
  input: { track: true, multitouch: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#140a33" />
      <circle cx="40" cy="22" r="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.5" />
      <circle cx="74" cy="20" r="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.5" />
      <circle cx="57" cy="38" r="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.5" />
      <path d="M22 50L22 62L40 72M98 50L98 62L80 72" stroke="#7c3aed" strokeWidth="3" fill="none" />
      <path d="M42 70L56 74M78 70L64 74" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
      <path d="M92 30h4v10h-4z" fill="#fde047" />
      <circle cx="62" cy="58" r="4" fill="#e2e8f0" />
      <path d="M26 36l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#f9a8d4" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
