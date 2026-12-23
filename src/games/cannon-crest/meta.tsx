import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cannon-crest',
  category: 'strategy',
  long: true,
  title: 'Cannon Crest',
  description: 'Turn-based artillery: twelve tank duels across hills, mesas, snow and ember nights. Read the wind, blast the ground away, buy heavy shells and cluster bombs, and outshoot sharper rivals. Saves each turn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag back from anywhere to aim and set power, then tap FIRE; ◀ ▶ drive; tap the weapon to switch',
    keyboard: 'Left/Right aim, Up/Down power, Space fires, Q/E switch weapon, 1/2 drive',
  },
  input: { track: true, noTap: true },
  stages: 12,
  variants: difficulty('Rivals aim worse', 'The full campaign', 'Sharper, tougher rivals'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
