import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'fairway-isles',
  category: 'sports',
  long: true,
  title: 'Fairway Isles',
  description: 'An eighteen-hole minigolf tour over three courses: meadow, sandy cove and crystal caves, with slopes, sand, water, bumpers, windmills and sliding blocks. Saves after every stroke.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag back anywhere to aim and set power, then let go',
    keyboard: 'Left/Right aim, Up/Down power, Space putts',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#2f5d2a" />
      <rect x="22" y="6" width="76" height="68" rx="4" fill="#6fbf4a" stroke="#8b5a2b" strokeWidth="3" />
      <rect x="22" y="20" width="76" height="8" fill="#5eae3d" />
      <rect x="22" y="44" width="76" height="8" fill="#5eae3d" />
      <circle cx="44" cy="38" r="6" fill="#e8d29a" />
      <rect x="66" y="30" width="22" height="10" fill="#38bdf8" />
      <circle cx="60" cy="16" r="3" fill="#0f172a" />
      <path d="M60 16V4" stroke="#e2e8f0" strokeWidth="1" />
      <path d="M60 4L68 6L60 9Z" fill="#ef4444" />
      <circle cx="56" cy="64" r="2.6" fill="#fff" />
      <path d="M56 64L59 50" stroke="#fff" strokeWidth="0.8" strokeDasharray="2 2" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
