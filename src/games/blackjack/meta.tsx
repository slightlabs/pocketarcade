import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'blackjack',
  category: 'cards',
  title: 'Blackjack',
  description: 'Beat the dealer to 21 without going over. Start with 100 chips and see what you have left; a hint teaches basic strategy.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap chips to bet, then Deal; Hit, Stand, Double or Split', keyboard: 'Arrows and Space pick; 1 hit, 2 stand, 3 double, 4 split, Up hint' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Session',
    default: '10',
    choices: [
      { id: '10', label: '10 hands', hint: 'A quick visit' },
      { id: '25', label: '25 hands', hint: 'A longer night' },
    ],
  },
  scoreLabel: 'chips',
  preview: svg(
    <>
      <g transform="rotate(-8 50 44)">
        <rect x="34" y="22" width="28" height="40" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
        <text x="38" y="34" fontSize="11" fill="#0f172a" fontWeight="800">
          A
        </text>
        <text x="48" y="54" fontSize="14" textAnchor="middle" fill="#0f172a">
          ♠
        </text>
      </g>
      <g transform="rotate(8 70 44)">
        <rect x="58" y="22" width="28" height="40" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
        <text x="62" y="34" fontSize="11" fill="#dc2626" fontWeight="800">
          K
        </text>
        <text x="72" y="54" fontSize="14" textAnchor="middle" fill="#dc2626">
          ♥
        </text>
      </g>
      <circle cx="96" cy="64" r="9" fill="#b91c1c" stroke="#fef3c7" strokeWidth="1.5" strokeDasharray="3 2" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Gánale al crupier acercándote a 21 sin pasarte. Empieza con 100 fichas y mira cuántas te quedan; la pista enseña la estrategia básica.',
      controls: { touch: 'Toca fichas para apostar y Repartir; Pedir, Plantarse, Doblar o Dividir', keyboard: 'Flechas y Espacio eligen; 1 pedir, 2 plantarse, 3 doblar, 4 dividir, Arriba pista' },
      scoreLabel: 'fichas',
      variantsLabel: 'Sesión',
      choices: { '10': { label: '10 manos', hint: 'Una visita rápida' }, '25': { label: '25 manos', hint: 'Una noche larga' } },
    },
  },
};

export default meta;
