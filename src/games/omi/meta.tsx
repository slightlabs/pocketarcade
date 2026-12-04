import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'omi',
  category: 'cards',
  title: 'Omi',
  description: 'The Sri Lankan trick-taking game. Team up with your partner, call trumps and win the most of eight tricks.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap a suit to call trumps, tap a card to play it', keyboard: '← → pick a card, Space plays · 1–4 call trumps' },
  input: { track: true, noTap: true },
  variants: difficulty('Relaxed opponents', 'Players who count the high cards', 'Players who remember who is out of a suit'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#0f3d3a" />
      <rect x="47" y="6" width="26" height="22" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
      <rect x="10" y="29" width="22" height="26" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
      <rect x="88" y="29" width="22" height="26" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
      <rect x="36" y="44" width="24" height="33" rx="3" fill="#f8fafc" />
      <text x="40" y="55" fontSize="9" fontWeight="800" fill="#dc2626">A</text>
      <text x="45" y="71" fontSize="13" fill="#dc2626">{'♥︎'}</text>
      <rect x="62" y="40" width="24" height="33" rx="3" fill="#f8fafc" stroke={C.amber} strokeWidth="1.5" />
      <text x="66" y="51" fontSize="9" fontWeight="800" fill="#0f172a">J</text>
      <text x="71" y="67" fontSize="13" fill="#0f172a">{'♠︎'}</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'El juego de bazas de Sri Lanka. Forma equipo con tu compañero, elige triunfo y gana la mayoría de las ocho bazas.',
      controls: { touch: 'Toca un palo para elegir triunfo y una carta para jugarla', keyboard: '← → eligen carta, Espacio la juega · 1–4 eligen triunfo' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Rivales tranquilos' },
        normal: { hint: 'Jugadores que cuentan las cartas altas' },
        hard: { hint: 'Jugadores que recuerdan quién no tiene un palo' },
      },
    },
  },
};

export default meta;
