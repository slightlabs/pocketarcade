import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lumo-leap',
  category: 'arcade',
  long: true,
  title: 'Lumo Leap',
  description: 'Run, jump and stomp through five worlds to light the beacon.',
  width: 480,
  height: 320,
  controls: { touch: 'Hold ◀ ▶ to run, tap Jump (hold for higher)', keyboard: '← → run, Space or ↑ jumps (hold for higher)' },
  input: { pad: { move: true, action: 'Jump' } },
  stages: 5,
  variants: difficulty('5 lives, slower enemies', '3 lives', '2 lives, faster enemies'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="62" width="120" height="18" fill="#1c2a4a" />
      <rect x="0" y="62" width="120" height="5" fill={C.teal} />
      <rect x="44" y="40" width="24" height="8" fill="#3c4a70" />
      <rect x="76" y="34" width="10" height="10" fill={C.amber} />
      <rect x="22" y="48" width="12" height="14" rx="4" fill={C.cyan} />
      <rect x="27" y="51" width="5" height="5" fill="#fff" />
      <rect x="27" y="42" width="2" height="6" fill={C.cyan} />
      <rect x="26" y="40" width="4" height="4" fill="#fde047" />
      <rect x="96" y="54" width="12" height="8" rx="3" fill="#f97316" />
      <rect x="56" y="26" width="4" height="4" fill={C.amber} />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
