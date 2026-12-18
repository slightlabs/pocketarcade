import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'shardbound',
  category: 'adventure',
  also: ['puzzle'],
  long: true,
  title: 'Shardbound',
  description: 'A match-three adventure: swap gems to strike, guard, heal and charge a fiery Blaze through twenty-four battles and three bosses. Level up, visit the merchant and slay the Ember Dragon. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag a gem onto a neighbour, or tap two neighbours, to swap; tap Blaze when it glows',
    keyboard: 'Arrows move, Space picks a gem then an arrow swaps it, E casts Blaze',
  },
  input: { track: true, noTap: true },
  stages: 3,
  variants: difficulty('Weaker monsters', 'The full quest', 'Tougher monsters'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#14532d" />
      <ellipse cx="60" cy="18" rx="16" ry="12" fill="#84cc16" />
      <circle cx="54" cy="15" r="3" fill="#fef9c3" />
      <circle cx="66" cy="15" r="3" fill="#fef9c3" />
      <rect x="20" y="34" width="80" height="44" rx="4" fill="#292524" />
      <circle cx="32" cy="46" r="7" fill="#f87171" />
      <circle cx="48" cy="46" r="7" fill="#60a5fa" />
      <circle cx="64" cy="46" r="7" fill="#f87171" />
      <circle cx="80" cy="46" r="7" fill="#fde047" />
      <circle cx="32" cy="64" r="7" fill="#c084fc" />
      <circle cx="48" cy="64" r="7" fill="#f87171" />
      <circle cx="64" cy="64" r="7" fill="#f9a8d4" />
      <circle cx="80" cy="64" r="7" fill="#60a5fa" />
      <circle cx="96" cy="56" r="7" fill="#f9a8d4" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
