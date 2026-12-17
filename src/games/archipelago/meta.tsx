import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'archipelago',
  category: 'strategy',
  long: true,
  title: 'Archipelago',
  description: 'A whole sea empire in ten minutes. Explore the fog, settle islands, build ports and yards, study sails and guns, and hold enough of the map before rival captains do.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap your island, then another to sail; tap your island to build; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0e7aa8" />
      <g stroke="#f3e2b3" strokeWidth="4"><circle cx="24" cy="58" r="15" fill="#6fae5c" /><circle cx="94" cy="20" r="13" fill="#d9a520" /><circle cx="30" cy="16" r="9" fill="#6fae5c" /><circle cx="96" cy="62" r="11" fill="#6fae5c" /></g>
      <path d="M42 50Q60 30 78 26" stroke="#fff" strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
      <path d="M46 46h28l-6 10H52z" fill="#78350f" stroke="#1e293b" strokeWidth="2" />
      <path d="M60 46V20M60 22q16 6 0 20z" fill="#fff" stroke="#1e293b" strokeWidth="2" />
      <path d="M24 58V44l10 4-10 4" fill="#2563eb" stroke="#1e293b" strokeWidth="2" />
      <path d="M94 22V8l10 4-10 4" fill="#dc2626" stroke="#1e293b" strokeWidth="2" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
