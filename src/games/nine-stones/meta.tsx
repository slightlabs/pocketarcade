import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'nine-stones',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'Nine Stones',
  description: 'Learn the game of Go a step at a time. Start by capturing a single stone, work up to surrounding territory, and finish on a nine by nine board against a computer that reads ahead.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a crossing to place a stone; Pass and Undo', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#101c16" />
      <rect x="24" y="4" width="72" height="72" rx="4" fill="#dcb46c" />
      <path d="M32 12h56M32 26h56M32 40h56M32 54h56M32 68h56M32 12v56M46 12v56M60 12v56M74 12v56M88 12v56" stroke="#5b431c" />
      <g fill="#111827"><circle cx="46" cy="26" r="6.5" /><circle cx="46" cy="40" r="6.5" /><circle cx="60" cy="54" r="6.5" /><circle cx="74" cy="40" r="6.5" /></g>
      <g fill="#f8fafc" stroke="#94a3b8"><circle cx="60" cy="40" r="6.5" /><circle cx="60" cy="26" r="6.5" /><circle cx="74" cy="26" r="6.5" /><circle cx="74" cy="54" r="6.5" /></g>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
