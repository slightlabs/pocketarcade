import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'aether-wing',
  category: 'arcade',
  long: true,
  title: 'Aether Wing',
  description: 'A vertical shooter across five stages, from coral seas to the starfall rim, each ending in a bullet-storm boss. Power up, chain medals, drop bombs and choose an upgrade after every stage. Saves each stage.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to fly; you fire on your own; tap BOMB to clear the screen',
    keyboard: 'Arrows fly, Space drops a bomb',
  },
  input: { track: true, noTap: true },
  stages: 5,
  variants: difficulty('Slower bullets, an extra ship', 'The full storm', 'Faster, denser fire'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
