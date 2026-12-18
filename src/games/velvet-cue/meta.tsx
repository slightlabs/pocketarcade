import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'velvet-cue',
  category: 'sports',
  long: true,
  title: 'Velvet Cue',
  description: 'Eight-ball pool up a ladder of seven rivals, each sharper than the last. Best of three frames per match, real ball physics and fouls. Saves after every shot.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag on the table to aim, slide the power bar and let go to shoot; drag the cue ball when it is in hand',
    keyboard: 'Left/Right aim, Up/Down power, Space shoots',
  },
  input: { track: true, noTap: true },
  stages: 7,
  variants: difficulty('Rivals miss more', 'The full ladder', 'Rivals rarely miss'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#5b2e12" />
      <rect x="8" y="8" width="104" height="64" rx="4" fill="#0f6b46" />
      <circle cx="10" cy="10" r="5" fill="#000" />
      <circle cx="110" cy="10" r="5" fill="#000" />
      <circle cx="10" cy="70" r="5" fill="#000" />
      <circle cx="110" cy="70" r="5" fill="#000" />
      <circle cx="78" cy="40" r="5" fill="#facc15" />
      <circle cx="87" cy="35" r="5" fill="#dc2626" />
      <circle cx="87" cy="45" r="5" fill="#111827" />
      <circle cx="96" cy="30" r="5" fill="#2563eb" />
      <circle cx="96" cy="40" r="5" fill="#16a34a" />
      <circle cx="96" cy="50" r="5" fill="#f97316" />
      <circle cx="34" cy="40" r="5" fill="#f8fafc" />
      <path d="M28 40H4" stroke="#c08a4a" strokeWidth="3" strokeLinecap="round" />
      <path d="M40 40H72" stroke="#fff" strokeWidth="0.8" strokeDasharray="2 2" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
