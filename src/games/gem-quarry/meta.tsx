import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const gem = (x: number, y: number, fill: string) => (
  <path d={`M${x - 3} ${y - 4} h6 l3 3 l-6 7 l-6 -7 z`} fill={fill} />
);

const meta: GameMeta = {
  id: 'gem-quarry',
  category: 'puzzle',
  title: 'Gem Quarry',
  description: 'Slide the board to fuse matching gems. Stones drop in: fuse gems beside them to smash them.',
  width: 480,
  height: 480,
  controls: { touch: 'Swipe or use the arrow pad', keyboard: 'Arrow keys or WASD' },
  input: { swipe: true, dpad: true },
  variants: difficulty('A stone every 12 moves, breaks in one hit', 'A stone every 9 moves, two hits to break', 'A stone every 6 moves, two hits to break'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2, 3, 4].map((r) =>
        [0, 1, 2, 3, 4].map((c) => (
          <rect key={`${r}-${c}`} x={35 + c * 10.5} y={14 + r * 10.5} width="9" height="9" rx="1.5" fill={C.panel} />
        )),
      )}
      {gem(39.5, 19, '#2b5a9e')}
      {gem(50, 29.5, C.teal)}
      {gem(81.5, 50.5, C.amber)}
      {gem(60.5, 61, C.cyan)}
      <path d="M67 37 l3 -2 l4 0.5 l2 3 l-1 4 l-4 1.5 l-3 -1 z" fill="#7b8498" />
      <path d="M45.5 49 l3 -2 l4 0.5 l2 3 l-1 4 l-4 1.5 l-3 -1 z" fill="#7b8498" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Desliza el tablero para fusionar gemas iguales. Caen piedras: fusiona gemas a su lado para romperlas.',
      controls: { touch: 'Desliza o usa las flechas', keyboard: 'Flechas o WASD' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Una piedra cada 12 movimientos, se rompe de un golpe' },
        normal: { hint: 'Una piedra cada 9 movimientos, dos golpes para romperla' },
        hard: { hint: 'Una piedra cada 6 movimientos, dos golpes para romperla' },
      },
    },
  },
};

export default meta;
