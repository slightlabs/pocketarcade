import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'stonewall',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'Stonewall',
  description: 'A race with walls. Step towards the far side or spend a turn building a wall to send your rival the long way round, across twelve boards of mazes, gates and scarce stone.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square to step; pick a wall, tap a crossing, tap again to build', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1c1826" />
      <path d="M22 8h76v64H22z" fill="#3b354c" />
      <path d="M41 8v64M60 8v64M79 8v64M22 24h76M22 40h76M22 56h76" stroke="#1c1826" strokeWidth="3" />
      <path d="M42 40h36M41 41v30M79 9v30" stroke="#e7c08a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="69.5" cy="64" r="6.5" fill="#38bdf8" stroke="#fff" strokeWidth="2" />
      <circle cx="50.5" cy="16" r="6.5" fill="#f87171" stroke="#fff" strokeWidth="2" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
