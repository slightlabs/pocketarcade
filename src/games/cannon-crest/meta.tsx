import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cannon-crest',
  category: 'strategy',
  long: true,
  title: 'Cannon Crest',
  description: 'Turn-based artillery: twelve tank duels across hills, mesas, snow and ember nights. Read the wind, blast the ground away, buy heavy shells and cluster bombs, and outshoot sharper rivals. Saves each turn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag back from anywhere to aim and set power, then tap FIRE; ◀ ▶ drive; tap the weapon to switch',
    keyboard: 'Left/Right aim, Up/Down power, Space fires, Q/E switch weapon, 1/2 drive',
  },
  input: { track: true, noTap: true },
  stages: 12,
  variants: difficulty('Rivals aim worse', 'The full campaign', 'Sharper, tougher rivals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#7dd3fc" />
      <path d="M0 80V58Q20 46 40 54T80 50T120 56V80Z" fill="#65a30d" />
      <path d="M0 58Q20 46 40 54T80 50T120 56" stroke="#4ade80" strokeWidth="2" fill="none" />
      <rect x="14" y="46" width="14" height="6" rx="2" fill="#3b82f6" />
      <path d="M21 47L30 40" stroke="#1f2937" strokeWidth="2" />
      <rect x="92" y="44" width="14" height="6" rx="2" fill="#ef4444" />
      <path d="M99 45L90 38" stroke="#1f2937" strokeWidth="2" />
      <path d="M30 40Q60 0 86 42" stroke="#fff" strokeWidth="1" strokeDasharray="2 3" fill="none" />
      <circle cx="74" cy="22" r="2.5" fill="#fef08a" />
      <circle cx="96" cy="16" r="9" fill="#fde047" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
