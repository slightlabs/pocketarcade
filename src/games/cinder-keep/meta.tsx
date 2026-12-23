import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cinder-keep',
  category: 'strategy',
  long: true,
  title: 'Cinder Keep',
  description: 'Hold a castle for ten nights. Fight beside your towers in the dark, then spend the day on walls, towers and your hero. Saves each dawn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to move your hero, who strikes on their own; tap Burst for an ember blast; tap buttons by day',
    keyboard: 'Arrows move, Space bursts; by day arrows pick a button and Space presses it',
  },
  input: { track: true, noTap: true },
  stages: 10,
  variants: difficulty('Smaller, softer warbands', 'The full siege', 'Bigger, tougher warbands'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
