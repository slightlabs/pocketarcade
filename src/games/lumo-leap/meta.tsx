import { difficulty, type GameMeta } from '../../registry/kit';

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
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
