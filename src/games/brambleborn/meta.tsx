import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'brambleborn',
  category: 'strategy',
  also: ['adventure'],
  long: true,
  title: 'Brambleborn',
  description: 'A woodland auto-battler. Buy creatures, merge three alike into stronger ranks, build families for bonuses, and watch your band fight twenty rounds of rival armies. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a shop creature to buy; drag or tap creatures onto the field; Fight! starts the battle',
    keyboard: 'Arrow keys pick, Space acts, Q rerolls the shop, E levels up',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Weaker rivals, more health', 'A fair fight', 'Tougher rivals, less health'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
