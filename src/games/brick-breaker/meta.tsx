import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'brick-breaker',
  category: 'arcade',
  title: 'Brick Breaker',
  description: 'Bounce the ball and clear every brick.',
  width: 480,
  height: 640,
  controls: { touch: 'Drag to move · tap to launch', keyboard: '← → to move · Space to launch' },
  input: { track: true },
  variants: difficulty('5 lives, wider paddle, slower ball', '3 lives', '2 lives, narrow paddle, faster ball'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3, 4, 5].map((c) => (
          <rect key={`${r}-${c}`} x={8 + c * 18} y={8 + r * 9} width="15" height="6" fill={[C.red, C.amber, C.cyan][r]} />
        )),
      )}
      <circle cx="70" cy="50" r="3" fill={C.text} />
      <rect x="48" y="68" width="26" height="4" fill={C.cyan} />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Haz rebotar la bola y rompe todos los ladrillos.',
      controls: { touch: 'Arrastra para mover · toca para lanzar', keyboard: '← → para moverte · Espacio para lanzar' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: '5 vidas, pala más ancha, bola más lenta' },
        normal: { hint: '3 vidas' },
        hard: { hint: '2 vidas, pala estrecha, bola más rápida' },
      },
    },
  },
};

export default meta;
