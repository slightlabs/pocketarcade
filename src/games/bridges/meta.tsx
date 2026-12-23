import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bridges',
  category: 'puzzle',
  title: 'Bridges',
  description: 'Link every island with straight bridges: each needs as many as its number, at most two per pair, none crossing.',
  width: 360,
  height: 560,
  controls: { touch: 'Drag from an island towards a neighbour (or tap between them) to add a bridge; again for two, again to clear', keyboard: 'Arrows pick an island; Space, then an arrow adds a bridge; 0 hint' },
  input: { track: true, noTap: true },
  variants: difficulty('7×7 sea, about 9 islands', '9×9 sea, about 16 islands', '11×11 sea, about 21 islands'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
