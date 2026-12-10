import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'murmur',
  category: 'arcade',
  long: true,
  title: 'Murmur',
  description: 'Lead a starling flock north on its twelve-leg migration. Every bird flocks with its neighbours and follows your finger, so the whole cloud swirls and stretches as one. Stay tight: hawks pick off stragglers, but a hawk that dives into a dense swirl gets confused and gives up. Thread the flock through gaps in tree lines and pylons, dodge lightning in storm fronts, and sweep past lone starlings to gather them in. Your flock carries over from leg to leg, all the way home to the roost. Saves after every leg.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag to lead the flock',
    keyboard: 'Arrows move the lead point',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Fewer hawks, wider gaps', 'A real migration', 'Hawks and tight gaps'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#4d7c0f" />
      <rect x="4" y="4" width="34" height="34" fill="#ca8a04" />
      <rect x="44" y="44" width="34" height="34" fill="#365314" />
      <path d="M90 0Q70 40 96 80" stroke="#38bdf8" strokeWidth="6" fill="none" />
      <g fill="#0f0a1e">
        <path d="M40 30l6 2-6 2-1-2z" />
        <path d="M50 26l6 2-6 2-1-2z" />
        <path d="M46 38l6 2-6 2-1-2z" />
        <path d="M58 34l6 2-6 2-1-2z" />
        <path d="M54 44l6 2-6 2-1-2z" />
        <path d="M64 26l6 2-6 2-1-2z" />
        <path d="M66 40l6 2-6 2-1-2z" />
      </g>
      <path d="M100 18l12 4-12 4-3-4z" fill="#7c2d12" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
