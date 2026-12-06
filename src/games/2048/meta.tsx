import { C, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: '2048',
  category: 'puzzle',
  title: '2048',
  description: 'The classic number puzzle. Slide the board, merge matching tiles, and build the 2048 tile. Bigger boards for bigger scores.',
  width: 480,
  height: 560,
  controls: { touch: 'Swipe or use the arrow pad · tap Undo to take back a move', keyboard: 'Arrow keys or WASD · Backspace or 0 undoes' },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  variants: {
    label: 'Board',
    default: '4',
    choices: [
      { id: '4', label: '4×4', hint: 'The classic board' },
      { id: '5', label: '5×5', hint: 'More room to plan' },
      { id: '6', label: '6×6', hint: 'The big board, bigger scores' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${r}-${c}`} x={30 + c * 15} y={12 + r * 15} width="13" height="13" rx="2.5" fill={C.panel} />
        )),
      )}
      <rect x="30" y="12" width="13" height="13" rx="2.5" fill="#1e3a6e" />
      <text x="36.5" y="22" fontSize="8" fontWeight="700" fill={C.text} textAnchor="middle" fontFamily="monospace">2</text>
      <rect x="45" y="27" width="13" height="13" rx="2.5" fill="#2b5a9e" />
      <text x="51.5" y="37" fontSize="8" fontWeight="700" fill={C.text} textAnchor="middle" fontFamily="monospace">4</text>
      <rect x="60" y="42" width="13" height="13" rx="2.5" fill="#0f766e" />
      <text x="66.5" y="52" fontSize="8" fontWeight="700" fill={C.text} textAnchor="middle" fontFamily="monospace">8</text>
      <rect x="75" y="57" width="13" height="13" rx="2.5" fill="#14b8a6" />
      <text x="81.5" y="67" fontSize="8" fontWeight="700" fill="#062a26" textAnchor="middle" fontFamily="monospace">16</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'El clásico puzle de números. Desliza el tablero, une fichas iguales y construye la ficha 2048. Tableros más grandes para más puntos.',
      controls: { touch: 'Desliza o usa las flechas · toca Deshacer para volver atrás', keyboard: 'Flechas o WASD · Retroceso o 0 deshace' },
      scoreLabel: 'puntos',
      variantsLabel: 'Tablero',
      choices: {
        '4': { hint: 'El tablero clásico' },
        '5': { hint: 'Más espacio para planear' },
        '6': { hint: 'El tablero grande, más puntos' },
      },
    },
  },
};

export default meta;
