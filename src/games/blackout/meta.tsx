import { difficulty, svg, type GameMeta } from '../../registry/kit';

// 4×4 preview: a plus of lit cells.
const LIT = new Set([1, 4, 5, 6, 9, 15]);

const meta: GameMeta = {
  id: 'blackout',
  category: 'puzzle',
  title: 'Blackout',
  description: 'Tapping a light flips it and its neighbours. Switch the whole board off in as few moves as you can.',
  width: 360,
  height: 540,
  controls: { touch: 'Tap a light to flip it and its neighbours', keyboard: 'Arrows move, Space flips, 1 hint, 2 start over' },
  input: { track: true, noTap: true },
  variants: difficulty('A 4×4 board', 'A 5×5 board', 'A 6×6 board'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {Array.from({ length: 16 }, (_, i) => (
        <rect
          key={`c${i}`}
          x={36 + (i % 4) * 15}
          y={18 + Math.floor(i / 4) * 15}
          width="12"
          height="12"
          rx="2.5"
          fill={LIT.has(i) ? '#fbbf24' : '#1e293b'}
        />
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Apagón',
      description: 'Tocar una luz la cambia a ella y a sus vecinas. Apaga todo el tablero en el menor número de movimientos.',
      controls: { touch: 'Toca una luz para cambiarla junto con sus vecinas', keyboard: 'Flechas para moverte, Espacio cambia, 1 pista, 2 reinicia' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: 'Tablero de 4×4' }, normal: { hint: 'Tablero de 5×5' }, hard: { hint: 'Tablero de 6×6' } },
    },
  },
};

export default meta;
