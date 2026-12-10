import { difficulty, svg, type GameMeta } from '../../registry/kit';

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
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#78c850" />
      <rect x="0" y="0" width="120" height="16" fill="#7dd3fc" />
      <path d="M6 22L20 12L34 22Z" fill="#b91c1c" />
      <rect x="9" y="22" width="22" height="12" fill="#fef3c7" />
      <rect x="40" y="26" width="18" height="16" rx="2" fill="#8b5a2b" />
      <rect x="62" y="26" width="18" height="16" rx="2" fill="#4a2c17" />
      <rect x="84" y="26" width="18" height="16" rx="2" fill="#8b5a2b" />
      <rect x="40" y="46" width="18" height="16" rx="2" fill="#4a2c17" />
      <rect x="62" y="46" width="18" height="16" rx="2" fill="#8b5a2b" />
      <rect x="84" y="46" width="18" height="16" rx="2" fill="#4a2c17" />
      <circle cx="71" cy="34" r="4" fill="#22c55e" />
      <circle cx="49" cy="54" r="5" fill="#ea580c" />
      <circle cx="93" cy="34" r="3" fill="#dc2626" />
      <circle cx="93" cy="54" r="3" fill="#22c55e" />
      <circle cx="104" cy="12" r="5" fill="#fde047" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
