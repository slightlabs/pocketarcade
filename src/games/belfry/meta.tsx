import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'belfry',
  category: 'puzzle',
  long: true,
  title: 'Belfry',
  description: 'Ring the changes on a tower of bells. Each change swaps neighbouring bells, and no bell may move more than one place, just as real bells ring. Ring from rounds to a named row, such as Queens, Tittums or Backrounds, in as few changes as you can. Later peals keep the treble at the front, or make it move every change. Hear each row ring out and watch the bells\' paths trace across the chart. Twenty-four peals on four to eight bells, with an exact par for each. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap between two bells to swap them, then Ring; Undo steps back, Tip shows a good change',
    keyboard: 'Digits pick a pair (1 is bells one and two), arrows pick and Up or Down marks, Space rings, 0 undo, E tip, Q peals',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1a1426" />
      <path d="M10 28V18a50 14 0 0 1 100 0v10z" fill="#2a2140" />
      <rect x="10" y="16" width="100" height="3" fill="#4a3726" />
      {[22, 46, 70, 94].map((x) => (
        <path key={x} d={`M${x - 4} 19q-1 8-6 12h20q-5-4-6-12z`} fill="#eab308" />
      ))}
      <path d="M22 40L46 50L70 60L94 70" stroke="#ef4444" strokeWidth="2.5" fill="none" />
      <path d="M94 40L70 50L46 60L22 70" stroke="#3b82f6" strokeWidth="2.5" fill="none" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
