import { opponent, opponentEs, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'air-hockey',
  category: 'versus',
  title: 'Air Hockey',
  description: 'Slide your mallet, bank the puck off the rails and score past the keeper. First to seven; two players can share one screen.',
  width: 360,
  height: 600,
  controls: { touch: 'Drag your mallet in your half (2P: one player at each end)', keyboard: 'Arrow keys move your mallet' },
  input: { track: true, multitouch: true, noTap: true },
  variants: opponent('Slow and shoots straight', 'Picks the open corner', 'Quick, reads your shots and banks off the rails'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="30" y="4" width="68" height="88" rx="6" fill="#0a1f3d" stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="30" y1="48" x2="98" y2="48" stroke="#7dd3fc" strokeOpacity="0.5" />
      <circle cx="64" cy="48" r="10" fill="none" stroke="#7dd3fc" strokeOpacity="0.5" />
      <rect x="52" y="4" width="24" height="2.5" fill="#020617" />
      <rect x="52" y="89.5" width="24" height="2.5" fill="#020617" />
      <circle cx="58" cy="20" r="6.5" fill="#2dd4bf" />
      <circle cx="70" cy="76" r="6.5" fill="#fb7185" />
      <circle cx="78" cy="38" r="3.6" fill="#e2e8f0" />
      <path d="M71 70 L78 38" stroke="#e2e8f0" strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Hockey de aire',
      description: 'Desliza tu mazo, rebota el disco en las bandas y marca al portero. Gana quien llega a siete; dos personas pueden compartir pantalla.',
      controls: { touch: 'Arrastra tu mazo en tu mitad (2J: cada jugador en un extremo)', keyboard: 'Flechas para mover el mazo' },
      scoreLabel: 'puntos',
      ...opponentEs('Lento y tira recto', 'Busca la esquina libre', 'Rápido, lee tus tiros y juega a la banda'),
    },
  },
};

export default meta;
