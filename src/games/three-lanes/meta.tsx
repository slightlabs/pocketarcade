import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'three-lanes',
  category: 'strategy',
  also: ['cards'],
  title: 'Three Lanes',
  description: 'A card duel of bluffing and budgeting: nine cards, three lanes, one hidden play a round.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card, then tap a lane', keyboard: '1–9 pick a card, ← → pick a lane, Space plays it' },
  input: { track: true, noTap: true },
  variants: difficulty('Plays loosely', 'Weighs its options', 'Reads the whole hand'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
