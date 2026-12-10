import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'pitchside',
  category: 'sports',
  long: true,
  title: 'Pitchside',
  description: 'A five-a-side football season: fourteen live matches against seven rival clubs. Dribble, pass, tackle and shoot, then train your squad between matchdays and climb the league table. Saves between matches.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere on the pitch to run; Pass (or Tackle) and Shoot buttons below',
    keyboard: 'Arrow keys run, Space passes or tackles, E shoots',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Gentler rivals', 'A fair league', 'Stronger, pushier rivals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#16a34a" />
      <rect y="0" width="120" height="10" fill="#15803d" />
      <rect y="20" width="120" height="10" fill="#15803d" />
      <rect y="40" width="120" height="10" fill="#15803d" />
      <rect y="60" width="120" height="10" fill="#15803d" />
      <path d="M4 40h112M44 4h32v12H44z" stroke="#fff" strokeWidth="1.5" fill="none" />
      <circle cx="60" cy="40" r="12" stroke="#fff" strokeWidth="1.5" fill="none" />
      <circle cx="40" cy="52" r="5" fill="#2563eb" />
      <circle cx="78" cy="28" r="5" fill="#dc2626" />
      <circle cx="58" cy="22" r="5" fill="#2563eb" />
      <circle cx="70" cy="56" r="5" fill="#dc2626" />
      <circle cx="54" cy="14" r="2.5" fill="#fff" />
      <path d="M58 22l-4-8" stroke="#fff" strokeDasharray="2 2" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
