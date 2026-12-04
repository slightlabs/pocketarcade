import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'spare-change',
  category: 'brain',
  title: 'Spare Change',
  description: 'Run the till: give each customer the right change, with as few coins as you can. Learn to count up like a shopkeeper.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap coins to make the change, then Give', keyboard: '1–8 add a coin · 0 takes one back · arrows and Space · Space gives' },
  input: { track: true, noTap: true },
  variants: difficulty('Change from 10 or 20, coins up to 10', 'Prices up to 95, coins up to 50', 'Prices in the hundreds, notes too'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="14" y="10" width="92" height="24" rx="5" fill={C.panel} />
      <text x="36" y="27" textAnchor="middle" fontSize="12" fontWeight="800" fill={C.text} fontFamily="monospace">37</text>
      <text x="60" y="27" textAnchor="middle" fontSize="10" fill="#8a9bbd">→</text>
      <rect x="72" y="16" width="26" height="13" rx="2" fill="#166534" />
      <text x="85" y="26" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ecfdf5" fontFamily="monospace">50</text>
      {[
        [26, 1, '#b45309'],
        [48, 2, '#b45309'],
        [72, 10, '#94a3b8'],
      ].map(([x, v, c]) => (
        <g key={v}>
          <circle cx={x as number} cy="56" r="10" fill={c as string} />
          <text x={x as number} y="60" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0b1530" fontFamily="monospace">
            {v}
          </text>
        </g>
      ))}
      <text x="96" y="60" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.amber} fontFamily="monospace">13</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Lleva la caja: da a cada cliente el cambio justo, con las menos monedas posibles. Aprende a contar hacia arriba como en las tiendas.',
      controls: { touch: 'Toca monedas para formar el cambio y luego Dar', keyboard: '1–8 añaden una moneda · 0 quita una · flechas y Espacio · Espacio da el cambio' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Cambio de 10 o 20, monedas hasta 10' },
        normal: { hint: 'Precios hasta 95, monedas hasta 50' },
        hard: { hint: 'Precios de cientos, también billetes' },
      },
    },
  },
};

export default meta;
