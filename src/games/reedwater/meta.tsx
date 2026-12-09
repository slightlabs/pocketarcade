import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'reedwater',
  category: 'arcade',
  title: 'Reedwater',
  description: 'A fishing career across five waters, from a millpond to the open deep. Cast, strike when the float dips, and play each fish on a line that can snap. Thirty species keep their own baits, depths and hours; sell the catch for better tackle until the journal is full. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold on the water to charge and release to cast; tap to strike; hold to reel and let go to ease the line',
    keyboard: 'Hold Space to charge and release to cast; Space strikes; hold Space to reel; arrows and Space work the menus',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Gentler fish, longer bites', 'A fair fight', 'Strong fish, quick bites'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="34" fill="#7dd3fc" />
      <circle cx="96" cy="14" r="7" fill="#fde047" />
      <rect y="34" width="120" height="46" fill="#0e7490" />
      <rect x="0" y="30" width="26" height="4" fill="#78350f" />
      <circle cx="12" cy="20" r="3" fill="#fcd9b6" />
      <rect x="9" y="22" width="6" height="8" fill="#b45309" />
      <path d="M14 24Q30 8 36 6" stroke="#292524" strokeWidth="1.5" fill="none" />
      <path d="M36 6Q60 20 76 34V58" stroke="#fff" strokeWidth="0.8" fill="none" />
      <circle cx="76" cy="33" r="2.5" fill="#ef4444" />
      <ellipse cx="84" cy="60" rx="12" ry="5" fill="#be185d" />
      <path d="M72 60l-6-5v10z" fill="#be185d" />
      <ellipse cx="40" cy="70" rx="8" ry="3" fill="rgba(15,23,42,0.5)" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
