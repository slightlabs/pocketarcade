import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'banner-tactics',
  category: 'strategy',
  long: true,
  title: 'Banner Tactics',
  description: 'A twelve-battle tactics campaign. Move your knight, archer, mage and cleric across forests, hills and rivers, level them up, recruit more, and face the Warlord and the Ember Wyrm. Saves every move.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a unit, a blue tile to move, then a red foe twice to attack (green to heal)',
    keyboard: 'Arrows move the cursor, Space selects, 0 cancels, Q waits, E ends the turn',
  },
  input: { track: true, noTap: true },
  stages: 12,
  variants: difficulty('Weaker, fewer foes', 'A fair fight', 'Stronger, larger warbands'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
