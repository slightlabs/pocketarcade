import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bubble-pop',
  category: 'arcade',
  title: 'Bubble Pop',
  description: 'Aim, bounce and match three bubbles to pop them. Drop whole clusters for big points.',
  width: 360,
  height: 620,
  controls: { touch: 'Drag to aim, let go to fire. Tap your bubble to swap', keyboard: '← → aim, Space fires, ↓ swaps' },
  input: { track: true, noTap: true },
  variants: difficulty('4 colours, slow ceiling', '5 colours', '6 colours, fast ceiling'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
