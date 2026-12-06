import { difficulty, svg, type GameMeta } from '../../registry/kit';

const pic = (y: number, star: string, k: string) => (
  <g key={k}>
    <rect x="26" y={y} width="76" height="34" rx="4" fill="#bae6fd" />
    <path d={`M26 ${y + 24} Q60 ${y + 16} 102 ${y + 25} V${y + 34} H26 Z`} fill="#4ade80" />
    <circle cx="44" cy={y + 14} r="6" fill="#ef4444" />
    <polygon points={`80,${y + 6} 83,${y + 13} 90,${y + 13} 84,${y + 17} 86,${y + 24} 80,${y + 20} 74,${y + 24} 76,${y + 17} 70,${y + 13} 77,${y + 13}`} fill={star} />
  </g>
);

const meta: GameMeta = {
  id: 'spot-difference',
  category: 'kids',
  title: 'Spot the Difference',
  description: 'Two pictures, a few changes. Tap everything that is different in the bottom picture.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap a difference in either picture', keyboard: 'Arrows step through objects, Space picks, 1 hint' },
  input: { track: true, noTap: true },
  variants: difficulty('3 differences', '5 differences', '7 differences'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {pic(10, '#facc15', 'a')}
      {pic(52, '#8b5cf6', 'b')}
      <circle cx="80" cy="67" r="12" fill="none" stroke="#16a34a" strokeWidth="2.5" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Las diferencias',
      description: 'Dos dibujos y unos cuantos cambios. Toca todo lo que sea distinto en el dibujo de abajo.',
      controls: { touch: 'Toca una diferencia en cualquiera de los dibujos', keyboard: 'Flechas recorren los objetos, Espacio elige, 1 pista' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: '3 diferencias' }, normal: { hint: '5 diferencias' }, hard: { hint: '7 diferencias' } },
    },
  },
};

export default meta;
