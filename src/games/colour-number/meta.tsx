import { svg, type GameMeta } from '../../registry/kit';

// A small heart, half painted.
const ROWS = ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];

const meta: GameMeta = {
  id: 'colour-number',
  category: 'kids',
  title: 'Colour by Number',
  description: 'Pick a colour, then paint every cell with its number to reveal a pixel picture.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap a colour, then tap or drag over the cells with its number', keyboard: 'Number keys pick a colour, arrows move, Space paints' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Picture',
    default: 'small',
    choices: [
      { id: 'small', label: 'Small', hint: '10×10, a quick paint' },
      { id: 'big', label: 'Big', hint: '14×14, more detail' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      {ROWS.flatMap((row, r) =>
        [...row].map((ch, c) => {
          const filled = c < 4;
          return (
            <g key={`p${r}-${c}`}>
              <rect x={36 + c * 8} y={22 + r * 8} width="8" height="8" fill={filled ? (ch === 'R' ? '#e11d48' : '#fdf2f8') : '#ffffff'} stroke="#cbd5e1" strokeWidth="0.4" />
              {!filled && (
                <text x={40 + c * 8} y={28.5 + r * 8} fontSize="5" textAnchor="middle" fill="#64748b">
                  {ch === 'R' ? 2 : 1}
                </text>
              )}
            </g>
          );
        }),
      )}
      <circle cx="104" cy="34" r="6" fill="#fdf2f8" />
      <circle cx="104" cy="52" r="6" fill="#e11d48" stroke="#fbbf24" strokeWidth="2" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Colorea por números',
      description: 'Elige un color y pinta cada casilla con su número para descubrir un dibujo de píxeles.',
      controls: { touch: 'Toca un color y luego toca o arrastra sobre las casillas con su número', keyboard: 'Los números eligen color, flechas para moverte, Espacio pinta' },
      scoreLabel: 'puntos',
      variantsLabel: 'Dibujo',
      choices: { small: { label: 'Pequeño', hint: '10×10, para pintar rápido' }, big: { label: 'Grande', hint: '14×14, con más detalle' } },
    },
  },
};

export default meta;
