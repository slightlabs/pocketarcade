import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'snake',
  category: 'arcade',
  title: 'Snake',
  description: 'Eat, grow, and don’t bite your own tail.',
  width: 480,
  height: 480,
  controls: { touch: 'Swipe or use the arrow pad', keyboard: 'Arrow keys or WASD' },
  input: { swipe: true, dpad: true },
  variants: difficulty('Slower, and the edges wrap around', 'Speeds up as you grow', 'Fast from the first move'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="20" y="40" width="50" height="8" fill={C.teal} />
      <rect x="62" y="24" width="8" height="24" fill={C.teal} />
      <rect x="62" y="24" width="22" height="8" fill={C.cyan} />
      <rect x="96" y="25" width="6" height="6" fill={C.amber} />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Come, crece y no te muerdas la cola.',
      controls: { touch: 'Desliza o usa las flechas', keyboard: 'Flechas o WASD' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Más lenta, y los bordes dan la vuelta' },
        normal: { hint: 'Acelera a medida que creces' },
        hard: { hint: 'Rápida desde el primer movimiento' },
      },
    },
  },
};

export default meta;
