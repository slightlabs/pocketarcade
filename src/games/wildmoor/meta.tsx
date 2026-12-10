import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'wildmoor',
  category: 'sim',
  long: true,
  title: 'Wildmoor',
  description: 'Run a wildlife sanctuary for three years. Lay paths, build meadow, savanna, arctic and jungle habitats, adopt twelve kinds of animals, and keep visitors fed, rested and delighted to meet each year’s goals. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a tool below and tap or drag on the map; tap a habitat to adopt animals',
    keyboard: 'Arrow keys move the cursor, Space builds, Q and E switch tools',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More money, more visitors', 'The standard sanctuary', 'Tighter budget, fewer visitors'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#65a30d" />
      <rect x="54" y="0" width="12" height="80" fill="#d6c7a1" />
      <rect x="0" y="40" width="120" height="10" fill="#d6c7a1" />
      <rect x="14" y="6" width="34" height="30" fill="#fcd34d" stroke="#78350f" strokeWidth="2" />
      <rect x="72" y="6" width="34" height="30" fill="#f1f5f9" stroke="#78350f" strokeWidth="2" />
      <rect x="14" y="54" width="34" height="22" fill="#86efac" stroke="#78350f" strokeWidth="2" />
      <text x="31" y="28" fontSize="16" textAnchor="middle">🦒</text>
      <text x="89" y="28" fontSize="16" textAnchor="middle">🐧</text>
      <text x="31" y="72" fontSize="14" textAnchor="middle">🐇</text>
      <circle cx="90" cy="62" r="8" fill="#15803d" />
      <rect x="100" y="56" width="14" height="10" fill="#ef4444" />
      <circle cx="60" cy="20" r="2.5" fill="#3b82f6" />
      <circle cx="60" cy="60" r="2.5" fill="#ef4444" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
