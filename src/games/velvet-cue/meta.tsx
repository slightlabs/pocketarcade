import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'velvet-cue',
  category: 'sports',
  long: true,
  title: 'Velvet Cue',
  description: 'Eight-ball pool up a ladder of seven rivals, each sharper than the last. Best of three frames per match, real ball physics and fouls. Saves after every shot.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag on the table to aim, slide the power bar and let go to shoot; drag the cue ball when it is in hand',
    keyboard: 'Left/Right aim, Up/Down power, Space shoots',
  },
  input: { track: true, noTap: true },
  stages: 7,
  variants: difficulty('Rivals miss more', 'The full ladder', 'Rivals rarely miss'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
