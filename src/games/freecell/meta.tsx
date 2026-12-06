import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'freecell',
  category: 'cards',
  title: 'FreeCell',
  description: 'Every card face up: use the free cells to sort all four suits home, Ace to King. Almost every deal can be won.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card or run to move it, or drag it', keyboard: 'Arrows pick a cell or column, Space moves, Down to a free cell, Up undoes' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Free cells',
    default: '4',
    choices: [
      { id: '4', label: '4 cells', hint: 'Classic' },
      { id: '3', label: '3 cells', hint: 'Harder' },
      { id: '2', label: '2 cells', hint: 'For experts' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2, 3].map((i) => (
        <rect key={`s${i}`} x={14 + i * 26} y="10" width="22" height="30" rx="3" fill="none" stroke="rgba(148,163,184,0.5)" />
      ))}
      <rect x="14" y="10" width="22" height="30" rx="3" fill="#f8fafc" />
      <text x="17" y="20" fontSize="8" fill="#dc2626" fontWeight="800">
        Q
      </text>
      {[0, 1, 2].map((c) =>
        [0, 1, 2].map((r) => (
          <g key={`t${c}${r}`}>
            <rect x={30 + c * 26} y={48 + r * 10} width="22" height="30" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.5" />
            <text x={33 + c * 26} y={56 + r * 10} fontSize="7" fill={(c + r) % 2 ? '#dc2626' : '#0f172a'} fontWeight="800">
              {['9', '8', '7', '6', '5'][c + r]}
            </text>
          </g>
        )),
      )}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Carta blanca',
      description: 'Todas las cartas boca arriba: usa las celdas libres para llevar los cuatro palos a casa, del as al rey. Casi todas las partidas tienen solución.',
      controls: { touch: 'Toca una carta o escalera para moverla, o arrástrala', keyboard: 'Flechas eligen celda o columna, Espacio mueve, Abajo a una celda libre, Arriba deshace' },
      scoreLabel: 'puntos',
      variantsLabel: 'Celdas libres',
      choices: { '4': { label: '4 celdas', hint: 'Clásico' }, '3': { label: '3 celdas', hint: 'Más difícil' }, '2': { label: '2 celdas', hint: 'Para expertos' } },
    },
  },
};

export default meta;
