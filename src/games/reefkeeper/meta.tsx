import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'reefkeeper',
  category: 'sim',
  also: ['strategy'],
  long: true,
  title: 'Reefkeeper',
  description: 'Bring a coral reef back to life. Plant corals, add grazers to eat the weed and hunters to keep the grazers in check, then watch the food chain balance itself, or fall over. Keep twelve reefs healthy through storms, heatwaves and starfish plagues, and log thirty species.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a species to see what it eats, then Add; Play runs the days',
    keyboard: 'Arrows and Space press buttons, 1–4 switch lists, E plays or pauses, Q speed, 0 map',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
