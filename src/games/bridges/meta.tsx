import { difficulty, svg, type GameMeta } from '../../registry/kit';

const isl = (x: number, y: number, n: number, k: string) => (
  <g key={k}>
    <circle cx={x} cy={y} r="8" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.5" />
    <text x={x} y={y + 3.5} fontSize="10" textAnchor="middle" fill="#e6edf7" fontWeight="800">
      {n}
    </text>
  </g>
);

const meta: GameMeta = {
  id: 'bridges',
  category: 'puzzle',
  title: 'Bridges',
  description: 'Link every island with straight bridges: each needs as many as its number, at most two per pair, none crossing.',
  width: 360,
  height: 560,
  controls: { touch: 'Drag from an island towards a neighbour (or tap between them) to add a bridge; again for two, again to clear', keyboard: 'Arrows pick an island; Space, then an arrow adds a bridge; 0 hint' },
  input: { track: true, noTap: true },
  variants: difficulty('7×7 sea, about 9 islands', '9×9 sea, about 16 islands', '11×11 sea, about 21 islands'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <line x1="40" y1="24" x2="88" y2="24" stroke="#cbd5e1" strokeWidth="2" />
      <line x1="40" y1="21" x2="40" y2="72" stroke="#cbd5e1" strokeWidth="2" transform="translate(-3 0)" />
      <line x1="40" y1="21" x2="40" y2="72" stroke="#cbd5e1" strokeWidth="2" transform="translate(3 0)" />
      <line x1="40" y1="72" x2="72" y2="72" stroke="#cbd5e1" strokeWidth="2" />
      <line x1="88" y1="24" x2="88" y2="50" stroke="#cbd5e1" strokeWidth="2" />
      {isl(40, 24, 3, 'a')}
      {isl(88, 24, 2, 'b')}
      {isl(40, 72, 3, 'c')}
      {isl(72, 72, 1, 'd')}
      {isl(88, 50, 1, 'e')}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Puentes',
      description: 'Une todas las islas con puentes rectos: cada una necesita tantos como su número, como mucho dos por pareja y sin cruzarse.',
      controls: { touch: 'Arrastra desde una isla hacia su vecina (o toca entre ambas) para añadir un puente; otra vez para dos, otra para quitar', keyboard: 'Flechas eligen isla; Espacio y luego una flecha añade un puente; 0 pista' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: 'Mar de 7×7, unas 9 islas' }, normal: { hint: 'Mar de 9×9, unas 16 islas' }, hard: { hint: 'Mar de 11×11, unas 21 islas' } },
    },
  },
};

export default meta;
