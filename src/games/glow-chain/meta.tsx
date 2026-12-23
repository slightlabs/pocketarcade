import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'glow-chain',
  category: 'puzzle',
  title: 'Glow Chain',
  description: 'Drop pairs of orbs. Link four of a colour to pop them, and set off chains.',
  width: 300,
  height: 600,
  controls: { touch: 'Drag to move, tap to turn, flick down to drop', keyboard: '← → move, ↑ turn, ↓ faster, Space drops' },
  input: { track: true, noTap: true },
  variants: difficulty('4 colours, slow start', '4 colours', '5 colours, fast start'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
