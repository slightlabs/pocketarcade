import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'block-fit',
  category: 'puzzle',
  title: 'Block Fit',
  description: 'Drag shapes onto the board. Fill a row or column to clear it.',
  width: 360,
  height: 600,
  controls: { touch: 'Drag a shape onto the board', keyboard: 'Arrows move, Space places (or switches shape)' },
  input: { track: true, noTap: true },
  variants: difficulty('More small shapes', 'A fair mix', 'More big shapes'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="24" y="6" width="72" height="72" rx="5" fill="#081129" />
      <rect x="27" y="63" width="12" height="12" rx="2" fill="#60a5fa" />
      <rect x="39" y="63" width="12" height="12" rx="2" fill="#60a5fa" />
      <rect x="51" y="63" width="12" height="12" rx="2" fill="#4ade80" />
      <rect x="63" y="63" width="12" height="12" rx="2" fill="#4ade80" />
      <rect x="75" y="63" width="12" height="12" rx="2" fill="#4ade80" />
      <rect x="27" y="51" width="12" height="12" rx="2" fill="#fbbf24" />
      <rect x="27" y="39" width="12" height="12" rx="2" fill="#fbbf24" />
      <rect x="39" y="51" width="12" height="12" rx="2" fill="#fbbf24" />
      <rect x="75" y="51" width="12" height="12" rx="2" fill="#f87171" />
      <rect x="75" y="39" width="12" height="12" rx="2" fill="#f87171" />
      <rect x="63" y="27" width="12" height="12" rx="2" fill="#c084fc" opacity="0.5" />
      <rect x="75" y="27" width="12" height="12" rx="2" fill="#c084fc" opacity="0.5" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Arrastra piezas al tablero. Completa una fila o columna para despejarla.',
      controls: { touch: 'Arrastra una pieza al tablero', keyboard: 'Flechas para moverte, Espacio coloca (o cambia de pieza)' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Más piezas pequeñas' },
        normal: { hint: 'Una mezcla equilibrada' },
        hard: { hint: 'Más piezas grandes' },
      },
    },
  },
};

export default meta;
