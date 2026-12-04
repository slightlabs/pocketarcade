import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'glow-chain',
  category: 'puzzle',
  title: 'Glow Chain',
  description: 'Drop pairs of orbs. Link four of a colour to pop them, and set off chains.',
  width: 300,
  height: 600,
  controls: { touch: 'Drag to move, tap to turn, flick down to drop', keyboard: '← → move, ↑ turn, ↓ faster, Space drops' },
  input: { track: true, noTap: true },
  variants: difficulty('4 colours, slow start', '4 colours', '5 colours, fast start'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="36" y="4" width="48" height="74" rx="4" fill="#081129" />
      <circle cx="54" cy="16" r="6" fill="#4ade80" shapeRendering="geometricPrecision" />
      <circle cx="54" cy="29" r="6" fill="#f87171" shapeRendering="geometricPrecision" />
      <circle cx="42" cy="70" r="6" fill="#60a5fa" shapeRendering="geometricPrecision" />
      <circle cx="54" cy="70" r="6" fill="#60a5fa" shapeRendering="geometricPrecision" />
      <circle cx="66" cy="70" r="6" fill="#fbbf24" shapeRendering="geometricPrecision" />
      <circle cx="78" cy="70" r="6" fill="#fbbf24" shapeRendering="geometricPrecision" />
      <circle cx="42" cy="57" r="6" fill="#60a5fa" shapeRendering="geometricPrecision" />
      <circle cx="66" cy="57" r="6" fill="#f87171" shapeRendering="geometricPrecision" />
      <circle cx="78" cy="57" r="6" fill="#fbbf24" shapeRendering="geometricPrecision" />
      <circle cx="42" cy="44" r="6" fill="#4ade80" shapeRendering="geometricPrecision" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Deja caer parejas de orbes. Une cuatro del mismo color para explotarlos y provoca cadenas.',
      controls: { touch: 'Arrastra para mover, toca para girar, desliza hacia abajo para soltar', keyboard: '← → mueven, ↑ gira, ↓ acelera, Espacio suelta' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: '4 colores, empieza despacio' },
        normal: { hint: '4 colores' },
        hard: { hint: '5 colores, empieza rápido' },
      },
    },
  },
};

export default meta;
