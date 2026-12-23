import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'crownfall',
  category: 'strategy',
  long: true,
  title: 'Crownfall',
  description: 'Hex-island conquest across eight isles. Your land pays gold and your soldiers cost upkeep. Recruit militia, merge them into spearmen, knights and champions, raise towers, and break the rival houses by taking their capitals. Saves every turn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a soldier, then a highlighted tile; Recruit and Tower then tap your land; End turn when done',
    keyboard: 'Arrows move the cursor, Space selects, 1 recruit, 2 tower, 3 end turn',
  },
  input: { track: true, noTap: true },
  stages: 8,
  variants: difficulty('Weaker rivals, more gold', 'The full campaign', 'Richer, fiercer rivals'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
