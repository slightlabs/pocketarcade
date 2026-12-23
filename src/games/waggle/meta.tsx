import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'waggle',
  category: 'brain',
  also: ['sim'],
  long: true,
  title: 'Waggle',
  description: 'Read the honeybee\'s waggle dance and send the foragers to the flowers. On the comb, the angle of the scout\'s waggle run, measured from straight up, is the flowers\' direction measured from the sun. The longer she waggles, the farther away they are. The sun crosses the sky through the day, so the same dance points somewhere new by afternoon. Tap the meadow where you think the flowers are, and the closer you land, the more nectar comes home. Ten days, losing the helpers as you go: the sun ray, the distance rings, and on cloudy days the sun itself, which you work out from the clock. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Watch the dance, then tap the meadow where the flowers are',
    keyboard: 'Arrows move the marker on the meadow, Space sends the foragers, Q days',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
