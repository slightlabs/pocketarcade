import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'baseline',
  category: 'sports',
  long: true,
  title: 'Baseline',
  description: 'A tennis tour career. Your player runs to the ball; you time the swing as the ring closes, swipe sideways to aim, up for power and down for a drop shot. Serve with a toss and release. Eight tournaments on hard, clay, grass and indoor courts, three rounds each, against rivals who get faster and steadier. Win prize money, train speed, power, control and serve, and climb the world rankings. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Press and release to swing (or toss and serve); swipe while pressed to aim',
    keyboard: 'Hold and release Space to swing or serve; arrows aim (up power, down drop)',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Gentler rivals', 'A fair tour', 'Sharper rivals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#15803d" />
      <rect width="120" height="22" fill="#7dd3fc" />
      <rect y="16" width="120" height="8" fill="#475569" />
      <path d="M44 24H76L104 80H16Z" fill="#2563eb" />
      <path d="M44 24H76L104 80H16Z M60 24V80 M30 52H90" stroke="#f8fafc" strokeWidth="1.2" fill="none" />
      <path d="M26 46H94V50H26Z" fill="#0f172a" opacity="0.6" />
      <path d="M26 46H94" stroke="#fff" strokeWidth="1.5" />
      <circle cx="74" cy="36" r="2.5" fill="#d9f99d" />
      <circle cx="58" cy="66" r="3" fill="#f5d0b5" />
      <rect x="55" y="69" width="6" height="8" fill="#facc15" />
      <path d="M62 70l7-6" stroke="#1f2937" strokeWidth="1.5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
