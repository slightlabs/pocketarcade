import { svg, type GameMeta } from '../../registry/kit';

const cols = [0, 1, 2, 3, 4];

const meta: GameMeta = {
  id: 'spider',
  category: 'cards',
  title: 'Spider',
  description: 'Two-deck patience: build King-to-Ace runs of one suit in ten columns to clear them all.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card or run to move it, or drag it; tap the stock to deal ten', keyboard: 'Arrows pick a column, Space moves, Down deals, Up undoes' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Suits',
    default: '1',
    choices: [
      { id: '1', label: '1 suit', hint: 'All spades: the gentle way in' },
      { id: '2', label: '2 suits', hint: 'Spades and hearts' },
      { id: '4', label: '4 suits', hint: 'The real challenge' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      {cols.map((c) => (
        <g key={`c${c}`}>
          {[0, 1, 2].map((r) => (
            <rect key={`b${c}${r}`} x={22 + c * 18} y={14 + r * 5} width="15" height="21" rx="2" fill="#1e3a8a" stroke="#0f766e" strokeWidth="0.6" />
          ))}
          {[0, 1].map((r) => (
            <g key={`f${c}${r}`}>
              <rect x={22 + c * 18} y={29 + r * 12 + c * 3} width="15" height="21" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.5" />
              <text x={24 + c * 18} y={36 + r * 12 + c * 3} fontSize="6" fill="#0f172a" fontWeight="800">
                {['K', 'Q', 'J', '10', '9', '8'][c + r]}
              </text>
            </g>
          ))}
        </g>
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Araña',
      description: 'Solitario de dos barajas: forma escaleras del rey al as de un mismo palo en diez columnas hasta despejarlas todas.',
      controls: { touch: 'Toca una carta o escalera para moverla, o arrástrala; toca el mazo para repartir diez', keyboard: 'Flechas eligen columna, Espacio mueve, Abajo reparte, Arriba deshace' },
      scoreLabel: 'puntos',
      variantsLabel: 'Palos',
      choices: { '1': { label: '1 palo', hint: 'Todo picas: para empezar' }, '2': { label: '2 palos', hint: 'Picas y corazones' }, '4': { label: '4 palos', hint: 'El reto de verdad' } },
    },
  },
};

export default meta;
