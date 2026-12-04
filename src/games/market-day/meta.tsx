import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'market-day',
  category: 'strategy',
  daily: true,
  title: 'Market Day',
  description: 'Fifteen days to trade grain, cloth, glass and spice. Read the news, buy low, sell high.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap Buy and Sell on each good, then Next day',
    keyboard: '↑ ↓ pick a good, → buys, ← sells, 5 buys max, 0 sells all, Space for the next day',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More gold, news 3 days ahead', 'News 2 days ahead', 'Less gold, news a day ahead, wilder prices'),
  scoreLabel: 'gold',
  preview: svg(
    <>
      <rect x="8" y="6" width="104" height="68" rx="6" fill="#111d3d" />
      <path d="M16 54L30 46L44 50L58 30L72 36L86 18L104 24" stroke="#fbbf24" strokeWidth="3" fill="none" />
      <path d="M16 62L30 60L44 64L58 56L72 60L86 52L104 56" stroke="#60a5fa" strokeWidth="2" fill="none" opacity="0.8" />
      <circle cx="86" cy="18" r="4" fill="#fbbf24" />
      <text x="18" y="22" fontSize="12" fontWeight="800" fill="#fbbf24">◆ 640</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Quince días para comerciar con trigo, tela, vidrio y especias. Lee las noticias, compra barato y vende caro.',
      controls: {
        touch: 'Toca Comprar y Vender en cada producto y luego Día siguiente',
        keyboard: '↑ ↓ eligen producto, → compra, ← vende, 5 compra el máximo, 0 lo vende todo, Espacio pasa al día siguiente',
      },
      scoreLabel: 'oro',
      choices: {
        easy: { hint: 'Más oro, noticias con 3 días de antelación' },
        normal: { hint: 'Noticias con 2 días de antelación' },
        hard: { hint: 'Menos oro, noticias con un día, precios locos' },
      },
    },
  },
};

export default meta;
