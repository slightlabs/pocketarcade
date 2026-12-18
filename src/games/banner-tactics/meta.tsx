import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'banner-tactics',
  category: 'strategy',
  long: true,
  title: 'Banner Tactics',
  description: 'A twelve-battle tactics campaign. Move your knight, archer, mage and cleric across forests, hills and rivers, level them up, recruit more, and face the Warlord and the Ember Wyrm. Saves every move.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a unit, a blue tile to move, then a red foe twice to attack (green to heal)',
    keyboard: 'Arrows move the cursor, Space selects, 0 cancels, Q waits, E ends the turn',
  },
  input: { track: true, noTap: true },
  stages: 12,
  variants: difficulty('Weaker, fewer foes', 'A fair fight', 'Stronger, larger warbands'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#4d7c32" />
      <rect x="0" y="0" width="120" height="80" fill="none" stroke="#0002" />
      <path d="M0 20H120M0 40H120M0 60H120M20 0V80M40 0V80M60 0V80M80 0V80M100 0V80" stroke="#0000001f" />
      <rect x="60" y="0" width="20" height="40" fill="#1e5a8a" />
      <circle cx="30" cy="28" r="7" fill="#166534" />
      <circle cx="36" cy="24" r="6" fill="#22803d" />
      <rect x="0" y="40" width="40" height="20" fill="#3b82f655" />
      <rect x="80" y="20" width="20" height="20" fill="#ef444477" />
      <circle cx="90" cy="27" r="4" fill="#65a30d" />
      <path d="M85 38L87 31H93L95 38Z" fill="#65a30d" />
      <circle cx="30" cy="66" r="4" fill="#f1c9a5" />
      <path d="M25 77L27 70H33L35 77Z" fill="#94a3b8" />
      <rect x="22" y="69" width="4" height="6" fill="#1d4ed8" />
      <path d="M24 56V64M24 56L29 58L24 60" stroke="#3b82f6" strokeWidth="1.2" fill="#3b82f6" />
      <circle cx="50" cy="66" r="4" fill="#f1c9a5" />
      <path d="M45 77L47 70H53L55 77Z" fill="#6d28d9" />
      <path d="M46 63L50 56L54 63Z" fill="#6d28d9" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
