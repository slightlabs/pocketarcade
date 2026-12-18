import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'crownfall',
  category: 'strategy',
  long: true,
  title: 'Crownfall',
  description: 'Hex-island conquest across eight isles. Your land pays gold and your soldiers cost upkeep. Recruit militia, merge them into spearmen, knights and champions, raise towers, and break the rival houses by taking their capitals. Saves every turn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a soldier, then a highlighted tile; Recruit and Tower then tap your land; End turn when done',
    keyboard: 'Arrows move the cursor, Space selects, 1 recruit, 2 tower, 3 end turn',
  },
  input: { track: true, noTap: true },
  stages: 8,
  variants: difficulty('Weaker rivals, more gold', 'The full campaign', 'Richer, fiercer rivals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0e7490" />
      <path d="M30 14l10-6 10 6v12l-10 6-10-6z" fill="#93c5fd" />
      <path d="M50 14l10-6 10 6v12l-10 6-10-6z" fill="#93c5fd" />
      <path d="M40 32l10-6 10 6v12l-10 6-10-6z" fill="#93c5fd" />
      <path d="M60 32l10-6 10 6v12l-10 6-10-6z" fill="#bbd18f" />
      <path d="M80 32l10-6 10 6v12l-10 6-10-6z" fill="#fca5a5" />
      <path d="M50 50l10-6 10 6v12l-10 6-10-6z" fill="#bbd18f" />
      <path d="M70 50l10-6 10 6v12l-10 6-10-6z" fill="#fca5a5" />
      <rect x="35" y="14" width="10" height="7" fill="#d6d3d1" />
      <rect x="38" y="9" width="4" height="12" fill="#d6d3d1" />
      <path d="M40 9V4l6 2-6 2" fill="#3b82f6" />
      <circle cx="50" cy="34" r="2.5" fill="#fde68a" />
      <rect x="47" y="36" width="6" height="7" rx="2" fill="#3b82f6" />
      <circle cx="90" cy="34" r="2.5" fill="#fde68a" />
      <rect x="87" y="36" width="6" height="7" rx="2" fill="#ef4444" />
      <path d="M93 42V28" stroke="#e5e7eb" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
