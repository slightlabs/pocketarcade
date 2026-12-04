import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'glowtail',
  category: 'arcade',
  title: 'Glowtail',
  description: 'Swim through the deep, eat glowing orbs, and don’t tangle your tail.',
  width: 480,
  height: 640,
  controls: { touch: 'Drag anywhere: Glowtail swims towards your finger', keyboard: '← → to steer, or point with the mouse' },
  input: { track: true },
  variants: difficulty('Slower, and the edges wrap around', 'Speeds up as you grow', 'Fast from the start'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <path
        d="M18 62 C 34 40, 52 70, 66 48 S 86 26, 92 36"
        fill="none"
        stroke="#6d28d9"
        strokeWidth="7"
        strokeLinecap="round"
        shapeRendering="geometricPrecision"
      />
      <path
        d="M66 48 S 86 26, 92 36"
        fill="none"
        stroke={C.cyan}
        strokeWidth="8"
        strokeLinecap="round"
        shapeRendering="geometricPrecision"
      />
      <circle cx="93" cy="37" r="6" fill="#5eead4" shapeRendering="geometricPrecision" />
      <circle cx="104" cy="58" r="4" fill="#a78bfa" shapeRendering="geometricPrecision" />
      <circle cx="30" cy="22" r="4" fill={C.amber} shapeRendering="geometricPrecision" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Nada por las profundidades, come orbes brillantes y no te enredes con la cola.',
      controls: { touch: 'Arrastra en cualquier sitio: Glowtail nada hacia tu dedo', keyboard: '← → para girar, o apunta con el ratón' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Más lenta, y los bordes dan la vuelta' },
        normal: { hint: 'Acelera a medida que creces' },
        hard: { hint: 'Rápida desde el principio' },
      },
    },
  },
};

export default meta;
