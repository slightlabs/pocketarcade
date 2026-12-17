import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'shadow-network',
  category: 'strategy',
  long: true,
  title: 'Shadow Network',
  description: 'Build a chain of agents across a city full of informers. Read the numbers, work out who can be trusted, and stay a step ahead of the inspector on your trail.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a person, then Recruit, Check or Decoy; Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1c272c" />
      <path d="M18 62L44 40 72 52 100 22M44 40L52 14 100 22M72 52l30 12" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" fill="none" />
      <path d="M18 62L44 40 72 52" stroke="#60a5fa" strokeWidth="5" fill="none" />
      <g stroke="#fff" strokeWidth="2"><circle cx="18" cy="62" r="10" fill="#0f766e" /><circle cx="44" cy="40" r="11" fill="#2563eb" /><circle cx="72" cy="52" r="11" fill="#2563eb" /><circle cx="52" cy="14" r="9" fill="#b91c1c" /><circle cx="102" cy="64" r="9" fill="#546e7a" /></g>
      <path d="M100 8l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
      <path d="M42 35l3-1v12M41 46h8M68 48q4-4 7 0 0 3-7 8h8" stroke="#fff" strokeWidth="2.5" fill="none" />
      <path d="M48 10l8 8M56 10l-8 8" stroke="#fff" strokeWidth="2.5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
