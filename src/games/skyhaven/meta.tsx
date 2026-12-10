import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'skyhaven',
  category: 'sim',
  long: true,
  title: 'Skyhaven',
  description: 'Grow a colony on a floating island through seasons and storms, and light the Sky Beacon. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a building below, then tap the island to place it. Tap the speed button to hurry time',
    keyboard: 'Arrows move, 1–9 or Q/E pick a building, Space places or repairs, 0 clears, Backspace changes speed',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#6fbef0" />
      <rect x="0" y="50" width="120" height="30" fill="#d3efff" />
      <ellipse cx="22" cy="60" rx="18" ry="6" fill="#fff" opacity="0.7" />
      <path d="M30 34L60 20L90 34L60 48Z" fill="#8cc63f" />
      <path d="M30 34L60 48L60 54L30 40Z" fill="#5e4330" />
      <path d="M90 34L60 48L60 54L90 40Z" fill="#7c5a3c" />
      <path d="M36 40L60 54L84 40L62 76Z" fill="#4b3628" />
      <rect x="50" y="28" width="10" height="8" fill="#efe3c8" />
      <path d="M48 28L55 21L62 28Z" fill="#c2410c" />
      <path d="M72 32L76 20L80 32Z" fill="#15803d" />
      <rect x="64" y="30" width="3" height="10" fill="#f5f5f4" />
      <path d="M65.5 22V38M58 30H73" stroke="#fafaf9" strokeWidth="1.5" />
      <ellipse cx="98" cy="16" rx="9" ry="5" fill="#e11d48" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
