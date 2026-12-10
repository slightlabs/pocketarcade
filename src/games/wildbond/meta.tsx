import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'wildbond',
  category: 'adventure',
  long: true,
  title: 'Wildbond',
  description: 'A creature-collecting adventure. Choose a first companion, then explore eight regions to battle and catch wild creatures with lanterns. Eighteen species across flame, tide, leaf, spark, stone and gale, each evolving at level 14. Turn-based battles turn on elements, stat boosts, burns and smart switching. Build a team of four, rest at camp, and beat every regional Warden to become champion. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap Fight, Bag, Team or Run, then a move or item; tap to read on',
    keyboard: 'Arrow keys move between buttons, Space chooses',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Wild creatures and Wardens two levels lower', 'A fair journey', 'Wild creatures and Wardens two levels higher'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#bbf7d0" />
      <rect width="120" height="38" fill="#7dd3fc" />
      <ellipse cx="86" cy="36" rx="22" ry="6" fill="#fff" opacity="0.5" />
      <ellipse cx="34" cy="66" rx="26" ry="7" fill="#fff" opacity="0.5" />
      <ellipse cx="86" cy="26" rx="12" ry="10" fill="#0ea5e9" />
      <circle cx="80" cy="24" r="2.5" fill="#fff" />
      <circle cx="79.5" cy="24" r="1.3" fill="#111827" />
      <ellipse cx="32" cy="54" rx="16" ry="9" fill="#f97316" />
      <circle cx="44" cy="46" r="7" fill="#f97316" />
      <circle cx="46" cy="45" r="2" fill="#fff" />
      <path d="M16 52q-6-10 0-16q2 8 4 12z" fill="#fde047" />
      <rect x="8" y="6" width="40" height="6" rx="3" fill="#fff" />
      <rect x="10" y="8" width="26" height="2" fill="#22c55e" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
