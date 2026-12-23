import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dino-chomp',
  category: 'arcade',
  long: true,
  title: 'Dino Chomp',
  description: 'Run, jump, chomp and spin your dinosaur through forest, cliffs, fire and space to the trophy.',
  width: 480,
  height: 320,
  controls: {
    touch: 'Hold ◀ ▶ to run, Jump (hold for higher), Chomp to bite; Chomp in the air spins',
    keyboard: '← → run, Space or ↑ jumps, ↓ chomps (spins in the air)',
  },
  input: { pad: { move: true, action: 'Jump', action2: 'Chomp' } },
  stages: 12,
  variants: difficulty('5 lives, slower creatures', '3 lives', '2 lives, faster creatures'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
