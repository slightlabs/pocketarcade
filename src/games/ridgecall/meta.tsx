import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ridgecall',
  category: 'puzzle',
  long: true,
  title: 'Ridgecall',
  description: 'Carry a radio signal from the station to every village over real hills. Masts link only when they are in range and the line between their tips clears the ground, so a ridge, or a forest on it, cuts the signal. Water never blocks. Hold a finger on the map to see what a mast there would reach, then let go to build. Villages receive but never pass the signal on. Thirty maps across meadows, coast, highlands, old forest and high peaks; three stars for matching par. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold on the map to see what a mast would reach, let go to build; tap a mast to take it down',
    keyboard: 'Arrows move, Space builds or removes a mast, 0 or Backspace undoes, 1 tip, 2 clear, Q maps',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#14532d" />
      <path d="M0 62Q30 20 60 52T120 34V80H0z" fill="#4d7c0f" />
      <path d="M0 72Q40 50 80 70T120 64V80H0z" fill="#65a30d" />
      <path d="M16 70L28 46M28 46L60 40M60 40L96 30" stroke="#fde047" strokeWidth="1.5" />
      <path d="M12 74l4-12 4 12M24 50l4-10 4 10M56 44l4-10 4 10" stroke="#1f2937" strokeWidth="1.5" fill="none" />
      <circle cx="16" cy="62" r="2.5" fill="#ef4444" />
      <circle cx="28" cy="40" r="2" fill="#fde047" />
      <circle cx="60" cy="34" r="2" fill="#fde047" />
      <rect x="92" y="28" width="8" height="7" fill="#fef3c7" />
      <path d="M90 28l6-5 6 5z" fill="#b91c1c" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
