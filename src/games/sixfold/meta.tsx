import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sixfold',
  category: 'iq',
  also: ['brain'],
  long: true,
  daily: true,
  title: 'Sixfold',
  description: 'A thinking test: twelve puzzles across reasoning, deduction, space, memory, planning and numbers, ending in a six-sided profile to beat next time. The daily six is the same for everyone.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap; each puzzle explains itself first', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'of 100',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#151233" />
      <path d="M60 8 L88 24 V56 L60 72 L32 56 V24 Z" fill="none" stroke="#6b5fb5" strokeWidth="2" />
      <path d="M60 14 L82 28 L78 50 L60 66 L42 50 L46 32 Z" fill="#f0abfc" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
