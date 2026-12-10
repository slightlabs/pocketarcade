import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'brambleborn',
  category: 'strategy',
  also: ['adventure'],
  long: true,
  title: 'Brambleborn',
  description: 'A woodland auto-battler. Buy creatures, merge three alike into stronger ranks, build families for bonuses, and watch your band fight twenty rounds of rival armies. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a shop creature to buy; drag or tap creatures onto the field; Fight! starts the battle',
    keyboard: 'Arrow keys pick, Space acts, Q rerolls the shop, E levels up',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Weaker rivals, more health', 'A fair fight', 'Tougher rivals, less health'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#14532d" />
      <rect x="8" y="42" width="104" height="34" fill="#22c55e" opacity="0.18" />
      <rect x="8" y="6" width="104" height="34" fill="#f87171" opacity="0.14" />
      <path d="M8 41h104" stroke="#fde047" strokeDasharray="4 4" />
      <circle cx="34" cy="60" r="9" fill="#e7e5e4" />
      <ellipse cx="31" cy="47" rx="2" ry="6" fill="#e7e5e4" />
      <ellipse cx="37" cy="47" rx="2" ry="6" fill="#e7e5e4" />
      <circle cx="62" cy="60" r="9" fill="#fef3c7" />
      <path d="M51 58a11 8 0 0 1 22 0z" fill="#ef4444" />
      <circle cx="90" cy="60" r="10" fill="#78350f" />
      <circle cx="82" cy="52" r="3.5" fill="#78350f" />
      <circle cx="98" cy="52" r="3.5" fill="#78350f" />
      <circle cx="44" cy="22" r="9" fill="#7c3aed" />
      <circle cx="78" cy="22" r="9" fill="#f97316" />
      <path d="M62 48l10-20" stroke="#fef3c7" strokeWidth="1.5" />
      <text x="90" y="44" fontSize="9" fill="#fde047" textAnchor="middle">★★</text>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
