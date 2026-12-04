import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'pong',
  category: 'arcade',
  title: 'Pong vs. CPU',
  description: 'Outplay the computer, set after set.',
  width: 480,
  height: 640,
  controls: { touch: 'Drag to move your paddle', keyboard: '← → or A D to move' },
  input: { track: true },
  variants: difficulty('A forgiving opponent', 'The CPU sharpens each set', 'A sharp CPU from the first serve'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="46" y="8" width="28" height="4" fill={C.amber} />
      {[4, 24, 44, 64, 84, 104].map((x) => (
        <rect key={x} x={x} y="39" width="10" height="2" fill={C.panel} />
      ))}
      <circle cx="78" cy="30" r="3" fill={C.text} />
      <rect x="40" y="68" width="28" height="4" fill={C.cyan} />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Gana a la máquina, set tras set.',
      controls: { touch: 'Arrastra para mover tu pala', keyboard: '← → o A D para moverte' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Un rival que perdona' },
        normal: { hint: 'La CPU mejora en cada set' },
        hard: { hint: 'Una CPU afilada desde el primer saque' },
      },
    },
  },
};

export default meta;
