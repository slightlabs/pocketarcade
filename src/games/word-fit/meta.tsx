import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'word-fit',
  category: 'words',
  daily: true,
  title: 'Word Fit',
  description: 'A crossword with no clues: fit every listed word into the grid so all the crossings agree.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap a space, then a word; tap a filled space again to clear it', keyboard: 'Arrows move, Space picks a space, then arrows and Space pick a word, 0 clears' },
  input: { track: true, noTap: true },
  variants: difficulty('6 words', '9 words', '12 words'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {[
        [2, 1], [2, 2], [2, 3], [2, 4], [2, 5],
        [0, 2], [1, 2], [3, 2],
        [1, 5], [3, 5], [4, 5],
        [4, 4], [4, 6],
      ].map(([r, c]) => (
        <rect key={`${r}${c}`} x={22 + c! * 11} y={8 + r! * 13} width="10" height="12" fill={r === 2 ? '#e8edf7' : '#fde68a'} />
      ))}
      <text x="60" y="76" fontSize="9" fontWeight="700" fill="#2dd4bf" textAnchor="middle" fontFamily="monospace">
        CLAY · OPEN · RATS
      </text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Un crucigrama sin pistas: coloca cada palabra de la lista (en inglés) para que todos los cruces coincidan.',
      controls: { touch: 'Toca un hueco y luego una palabra; toca de nuevo un hueco lleno para vaciarlo', keyboard: 'Flechas para moverte, Espacio elige un hueco, luego flechas y Espacio eligen palabra, 0 vacía' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: '6 palabras' }, normal: { hint: '9 palabras' }, hard: { hint: '12 palabras' } },
    },
  },
};

export default meta;
