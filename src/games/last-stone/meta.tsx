import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'last-stone',
  category: 'iq',
  also: ['strategy'],
  long: true,
  title: 'Last Stone',
  description: 'Take turns taking stones; whoever takes the last one wins. The computer never slips, but you always start in a position you can win. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap stones to choose how many, then Take', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#14261a" />
      <ellipse cx="30" cy="56" rx="16" ry="12" fill="#cbd5e1" />
      <ellipse cx="62" cy="58" rx="16" ry="12" fill="#a8a29e" />
      <ellipse cx="46" cy="36" rx="16" ry="12" fill="#94a3b8" />
      <ellipse cx="96" cy="50" rx="16" ry="12" fill="#a3e635" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
