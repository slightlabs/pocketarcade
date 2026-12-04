import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'echo-grid',
  category: 'brain',
  title: 'Echo Grid',
  description: 'Watch a path light up, then tap it back from memory. One step longer every round.',
  width: 400,
  height: 640,
  controls: { touch: 'Watch, then tap the squares in the same order', keyboard: 'Arrows move · Space taps a square' },
  input: { track: true, noTap: true },
  variants: difficulty('3×3 grid, slower paths', '4×4 grid', 'Faster, and every third round backwards'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {Array.from({ length: 16 }, (_, i) => (
        <rect
          key={i}
          x={34 + (i % 4) * 14}
          y={12 + Math.floor(i / 4) * 14}
          width="12"
          height="12"
          rx="2.5"
          fill={[1, 6, 11].includes(i) ? C.cyan : i === 14 ? '#5eead4' : C.panel}
        />
      ))}
      {[0, 1, 2, 3].map((k) => (
        <circle key={k} cx={48 + k * 8} cy="74" r="2" fill={k < 3 ? C.cyan : '#2a3757'} />
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Mira cómo se ilumina un camino y repítelo de memoria. Un paso más largo en cada ronda.',
      controls: { touch: 'Mira y luego toca las casillas en el mismo orden', keyboard: 'Flechas para moverte · Espacio toca una casilla' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Cuadrícula de 3×3, caminos más lentos' },
        normal: { hint: 'Cuadrícula de 4×4' },
        hard: { hint: 'Más rápido, y cada tercera ronda al revés' },
      },
    },
  },
};

export default meta;
