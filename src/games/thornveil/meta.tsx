import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'thornveil',
  category: 'arcade',
  long: true,
  title: 'Thornveil',
  description: 'Survive ten minutes of night hordes. Your weapons fire on their own: walk, gather gems, level up and build bolts, blades, novas and lightning, then face the Night Lord. Coins buy lasting upgrades and open new maps.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to move; tap a card to choose an upgrade',
    keyboard: 'Arrow keys move; 1–3 or arrows and Space choose upgrades',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Weaker hordes', 'The full night', 'Tougher, faster hordes'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1f3b2c" />
      <ellipse cx="30" cy="20" rx="20" ry="12" fill="#24452f" />
      <ellipse cx="90" cy="62" rx="22" ry="12" fill="#24452f" />
      <circle cx="60" cy="40" r="34" fill="#fef08a" opacity="0.12" />
      <circle cx="60" cy="40" r="17" fill="none" stroke="#86efac" strokeDasharray="3 8" strokeWidth="3" />
      <path d="M53 48Q54 36 60 33Q66 36 67 48Z" fill="#4338ca" />
      <circle cx="60" cy="32" r="4.5" fill="#312e81" />
      <circle cx="61" cy="32.5" r="2.2" fill="#fde68a" />
      <rect x="67" y="38" width="3" height="4" fill="#fef08a" />
      <circle cx="22" cy="44" r="6" fill="#4d7c0f" />
      <circle cx="98" cy="30" r="6" fill="#4d7c0f" />
      <circle cx="96" cy="52" r="8" fill="#9f1239" />
      <path d="M14 66l6-3 2 2 2-2 6 3-6 0-2 1-2-1z" fill="#7c3aed" />
      <circle cx="84" cy="34" r="2.5" fill="#67e8f9" />
      <path d="M74 36L84 34" stroke="#67e8f9" strokeOpacity="0.4" strokeWidth="2" />
      <path d="M40 60l2 3 2-3-2-3z" fill="#38bdf8" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
