import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'crazy-eights',
  category: 'cards',
  title: 'Crazy Eights',
  description: 'Match the suit or number to shed your cards first; eights are wild. You against two computer players, first to 100.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card to play it; tap the deck to draw when you can’t', keyboard: 'Arrows pick a card, Space plays, Down draws' },
  input: { track: true, noTap: true },
  variants: difficulty('Relaxed computer players', 'Sensible play', 'Remembers what you lack'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="30" y="20" width="26" height="36" rx="3" fill="#1e3a8a" stroke="#0f766e" />
      <rect x="64" y="20" width="26" height="36" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
      <text x="68" y="31" fontSize="10" fill="#dc2626" fontWeight="800">
        8
      </text>
      <text x="77" y="49" fontSize="13" textAnchor="middle" fill="#dc2626">
        ♥
      </text>
      <circle cx="98" cy="38" r="8" fill="rgba(2,6,23,0.75)" />
      <text x="98" y="42" fontSize="10" textAnchor="middle" fill="#e2e8f0">
        ♣
      </text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Ochos locos',
      description: 'Iguala el palo o el número para quedarte sin cartas primero; los ochos son comodines. Tú contra dos rivales, el primero a 100.',
      controls: { touch: 'Toca una carta para jugarla; toca el mazo para robar si no puedes', keyboard: 'Flechas eligen carta, Espacio juega, Abajo roba' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: 'Rivales tranquilos' }, normal: { hint: 'Juego sensato' }, hard: { hint: 'Recuerda lo que te falta' } },
    },
  },
};

export default meta;
