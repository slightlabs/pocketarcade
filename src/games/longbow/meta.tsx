import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'longbow',
  category: 'sports',
  long: true,
  title: 'Longbow',
  description: 'An archery tournament career. Hold to draw, drag to aim, keep still to steady your breath, and let go at full draw. Read the wind from the flags and lead the moving targets. Eight events from the Village Fair to the Royal Final, four ends each against three rivals. Prize money buys a steadier bow, better arrows and longer breath. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Press and hold to draw, drag to aim, release to shoot',
    keyboard: 'Hold Space to draw, arrow keys aim, Q holds your breath, release Space to shoot',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Steadier bow, gentler rivals', 'A fair tournament', 'More sway, sharper rivals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="50" fill="#7dd3fc" />
      <rect y="50" width="120" height="30" fill="#65a30d" />
      <path d="M0 50L20 40L45 46L70 36L100 44L120 40V50Z" fill="#4d7c0f" />
      <circle cx="60" cy="38" r="20" fill="#f8fafc" />
      <circle cx="60" cy="38" r="16" fill="#1f2937" />
      <circle cx="60" cy="38" r="12" fill="#2563eb" />
      <circle cx="60" cy="38" r="8" fill="#dc2626" />
      <circle cx="60" cy="38" r="4" fill="#facc15" />
      <path d="M62 36l14-10" stroke="#78350f" strokeWidth="2" />
      <path d="M10 80Q60 56 110 80" stroke="#7c2d12" strokeWidth="4" fill="none" />
      <path d="M8 20h2v14h-2z" fill="#f5f5f4" />
      <path d="M10 20l10 3-10 3z" fill="#facc15" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
