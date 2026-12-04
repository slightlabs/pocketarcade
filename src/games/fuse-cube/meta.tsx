import { C, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'fuse-cube',
  category: 'puzzle',
  title: 'Fuse Cube',
  description: 'Tile Fuse in 3D: slide a cube of tiles six ways and fuse matching levels.',
  width: 480,
  height: 720,
  controls: {
    touch: 'Swipe up, down or along the cube’s diagonals, or tap the six arrows',
    keyboard: '↑ ↓ move between layers · ← → and Q E slide along the diagonals (or 7 8 9 / 1 2 3)',
  },
  input: { track: true, noTap: true },
  variants: {
    label: 'Cube',
    default: '3',
    choices: [
      { id: '3', label: '3×3×3', hint: '27 cells, three layers' },
      { id: '4', label: '4×4×4', hint: '64 cells, a long climb' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      <path d="M30 14v48M90 14v48M60 30v48" stroke="#9fb0d0" strokeOpacity="0.35" strokeDasharray="2 3" />
      {[14, 38, 62].map((y) => (
        <path key={y} d={`M60 ${y - 10}L90 ${y}L60 ${y + 10}L30 ${y}z`} fill={C.panel} />
      ))}
      <path d="M60 6L70 9.5L60 13L50 9.5z" fill="#1e3a6e" />
      <path d="M70 34.5L80 38L70 41.5L60 38z" fill={C.teal} />
      <path d="M50 34.5L60 38L50 41.5L40 38z" fill={C.teal} />
      <path d="M60 62L70 65.5L60 69L50 65.5z" fill={C.amber} />
      <path d="M80 58.5L90 62L80 65.5L70 62z" fill="#2b5a9e" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Tile Fuse en 3D: desliza un cubo de fichas en seis direcciones y fusiona los niveles iguales.',
      controls: {
        touch: 'Desliza arriba, abajo o por las diagonales del cubo, o toca las seis flechas',
        keyboard: '↑ ↓ cambian de capa · ← → y Q E deslizan por las diagonales (o 7 8 9 / 1 2 3)',
      },
      scoreLabel: 'puntos',
      variantsLabel: 'Cubo',
      choices: {
        '3': { hint: '27 casillas, tres capas' },
        '4': { hint: '64 casillas, una larga subida' },
      },
    },
  },
};

export default meta;
