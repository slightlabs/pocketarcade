import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sudoku',
  category: 'puzzle',
  daily: true,
  title: 'Sudoku',
  description: 'Fill the grid so every row, column and box has 1 to 9. A new puzzle every game.',
  width: 360,
  height: 590,
  controls: { touch: 'Tap a cell, then a number', keyboard: 'Arrows move, 1–9 fill, 0 or Backspace erase, Space toggles notes' },
  input: { track: true, noTap: true },
  variants: difficulty('40 clues to start', '32 clues', '26 clues'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="24" y="6" width="72" height="72" fill="#f1f5f9" />
      <path d="M48 6V78M72 6V78M24 30H96M24 54H96" stroke="#1e293b" strokeWidth="2" />
      <path d="M32 6V78M40 6V78M56 6V78M64 6V78M80 6V78M88 6V78M24 14H96M24 22H96M24 38H96M24 46H96M24 62H96M24 70H96" stroke="#94a3b8" strokeWidth="0.5" />
      <rect x="56" y="38" width="8" height="8" fill="#8fc1f0" />
      <text x="26" y="13" fontSize="7" fontWeight="700" fill="#0f172a">5</text>
      <text x="42" y="29" fontSize="7" fontWeight="700" fill="#0f172a">3</text>
      <text x="58" y="45" fontSize="7" fontWeight="700" fill="#1d4ed8">7</text>
      <text x="74" y="21" fontSize="7" fontWeight="700" fill="#0f172a">9</text>
      <text x="82" y="61" fontSize="7" fontWeight="700" fill="#0f172a">1</text>
      <text x="34" y="69" fontSize="7" fontWeight="700" fill="#1d4ed8">8</text>
      <text x="66" y="77" fontSize="7" fontWeight="700" fill="#0f172a">4</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Rellena la cuadrícula para que cada fila, columna y caja tenga del 1 al 9. Un puzle nuevo en cada partida.',
      controls: { touch: 'Toca una casilla y luego un número', keyboard: 'Flechas para moverte, 1–9 rellenan, 0 o Retroceso borran, Espacio activa las notas' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: '40 pistas al empezar' },
        normal: { hint: '32 pistas' },
        hard: { hint: '26 pistas' },
      },
    },
  },
};

export default meta;
