import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'hearthfield',
  category: 'sim',
  long: true,
  title: 'Hearthfield',
  description: 'A year on a little farm: till, plant, water and harvest through spring, summer and autumn. Grow nine crops, add sprinklers, clear more field and fill each season’s requests. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a tool, then tap the field; tap ripe crops to harvest; Sleep ends the day',
    keyboard: 'Arrows move, Space uses the tool, 1–4 tools, Q/E switch seeds, 5 shop, 6 requests, 7 sleep',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More gold, smaller requests', 'A full year', 'Less gold, bigger requests'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
