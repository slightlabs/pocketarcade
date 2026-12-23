import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'thornveil',
  category: 'arcade',
  long: true,
  title: 'Thornveil',
  description: 'Survive ten minutes of night hordes. Your weapons fire on their own: walk, gather gems, level up and build bolts, blades, novas and lightning, then face the Night Lord. Coins buy lasting upgrades and open new maps.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to move; tap a card to choose an upgrade',
    keyboard: 'Arrow keys move; 1–3 or arrows and Space choose upgrades',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Weaker hordes', 'The full night', 'Tougher, faster hordes'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
