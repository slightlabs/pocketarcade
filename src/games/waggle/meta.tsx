import { svg, type GameMeta } from '../../registry/kit';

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
  preview: svg(
    <>
      <rect width="120" height="80" fill="#b45309" />
      <path d="M20 60L60 20" stroke="#fde047" strokeWidth="2" strokeDasharray="4 3" />
      <path d="M20 60q-24-12 0-40M60 20q24 12 0 40" stroke="#fef3c7" strokeWidth="1.5" fill="none" />
      <ellipse cx="42" cy="38" rx="5" ry="9" transform="rotate(45 42 38)" fill="#facc15" />
      <path d="M38 40l7-7M41 43l7-7" stroke="#1c1917" strokeWidth="2" />
      <circle cx="98" cy="18" r="9" fill="#fde047" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
