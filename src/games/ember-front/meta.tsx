import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ember-front',
  category: 'strategy',
  long: true,
  title: 'Ember Front',
  description: 'Pocket tactics: four units, one move a turn. Break the enemy line across eight battles.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a unit, tap where it should go, then tap an enemy to attack',
    keyboard: 'Arrows move the cursor, Space selects, 5 ends the turn, 0 goes back',
  },
  input: { track: true, noTap: true },
  stages: 8,
  variants: difficulty('A careless commander', 'Thinks a move ahead', 'Thinks two moves ahead'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
