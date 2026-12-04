import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'mines',
  category: 'puzzle',
  title: 'Mines',
  description: 'Clear the field without hitting a mine. Numbers tell you how many are next door.',
  width: 360,
  height: 620,
  controls: { touch: 'Tap to dig, hold to flag (or switch to Flag mode)', keyboard: 'Arrows move, Space digs, 0 or Backspace flags' },
  input: { track: true, noTap: true },
  variants: difficulty('9×11, 12 mines', '10×14, 24 mines', '12×17, 42 mines'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="24" y="6" width="72" height="72" fill="#0e1a3a" />
      <rect x="24" y="6" width="36" height="18" fill="#3a5b90" />
      <rect x="78" y="6" width="18" height="36" fill="#3a5b90" />
      <rect x="24" y="60" width="72" height="18" fill="#3a5b90" />
      <text x="30" y="40" fontSize="13" fontWeight="800" fill="#60a5fa">1</text>
      <text x="48" y="40" fontSize="13" fontWeight="800" fill="#4ade80">2</text>
      <text x="66" y="58" fontSize="13" fontWeight="800" fill="#f87171">3</text>
      <text x="66" y="22" fontSize="13" fontWeight="800" fill="#60a5fa">1</text>
      <path d="M84 48V58M84 48L92 51L84 54" stroke="#e2e8f0" strokeWidth="1.5" fill="#f87171" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Despeja el campo sin pisar una mina. Los números dicen cuántas hay al lado.',
      controls: { touch: 'Toca para cavar, mantén para poner bandera (o cambia al modo Bandera)', keyboard: 'Flechas para moverte, Espacio cava, 0 o Retroceso pone bandera' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: '9×11, 12 minas' },
        normal: { hint: '10×14, 24 minas' },
        hard: { hint: '12×17, 42 minas' },
      },
    },
  },
};

export default meta;
