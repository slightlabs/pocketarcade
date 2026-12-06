import { difficulty, svg, type GameMeta } from '../../registry/kit';

// 3×3 preview: pump in the middle, pipes branching out to taps.
const segs: [number, number, number, number, string][] = [
  [64, 48, 64, 24, '#38bdf8'],
  [64, 48, 88, 48, '#38bdf8'],
  [64, 48, 40, 48, '#38bdf8'],
  [40, 48, 40, 72, '#38bdf8'],
  [64, 24, 88, 24, '#38bdf8'],
  [88, 48, 88, 72, '#64748b'],
  [64, 72, 88, 72, '#64748b'],
];

const meta: GameMeta = {
  id: 'waterworks',
  category: 'puzzle',
  title: 'Waterworks',
  description: 'Turn the pipe tiles until water from the pump reaches every tap, with no leaks.',
  width: 360,
  height: 540,
  controls: { touch: 'Tap a tile to turn it clockwise', keyboard: 'Arrows move, Space turns, 1 hint' },
  input: { track: true, noTap: true },
  variants: difficulty('A 5×5 board', 'A 7×7 board', 'A 9×9 board'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {segs.map(([x1, y1, x2, y2, c], k) => (
        <line key={`s${k}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth="7" strokeLinecap="round" />
      ))}
      <rect x="56" y="40" width="16" height="16" rx="3" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.5" />
      <circle cx="40" cy="72" r="5" fill="#e0f2fe" />
      <circle cx="88" cy="24" r="5" fill="#e0f2fe" />
      <circle cx="64" cy="72" r="5" fill="#94a3b8" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Fontanería',
      description: 'Gira las piezas de tubería hasta que el agua de la bomba llegue a todos los grifos, sin fugas.',
      controls: { touch: 'Toca una pieza para girarla en sentido horario', keyboard: 'Flechas para moverte, Espacio gira, 1 pista' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: 'Tablero de 5×5' }, normal: { hint: 'Tablero de 7×7' }, hard: { hint: 'Tablero de 9×9' } },
    },
  },
};

export default meta;
