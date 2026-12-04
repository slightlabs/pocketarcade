import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: '304',
  category: 'cards',
  title: '304',
  description: 'The Sri Lankan bidding game. Bid for points, hide a trump card, and catch the jacks and nines with your partner.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap − + to set a bid, then Bid or Pass. Tap a card to play it', keyboard: '← → set a bid or pick a card, Space bids or plays, ↓ passes' },
  input: { track: true, noTap: true },
  variants: difficulty('Cautious bidders who often play at random', 'Steady bidders who count the high cards', 'Bolder bidders who also read who is out of a suit'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#3b1d12" />
      <rect x="10" y="10" width="24" height="33" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
      <rect x="40" y="18" width="24" height="33" rx="3" fill="#f8fafc" />
      <text x="44" y="29" fontSize="9" fontWeight="800" fill="#0f172a">J</text>
      <text x="49" y="45" fontSize="13" fill="#0f172a">{'♣︎'}</text>
      <rect x="70" y="26" width="24" height="33" rx="3" fill="#f8fafc" />
      <text x="74" y="37" fontSize="9" fontWeight="800" fill="#dc2626">9</text>
      <text x="79" y="53" fontSize="13" fill="#dc2626">{'♦︎'}</text>
      <text x="60" y="74" fontSize="12" fontWeight="800" fill={C.amber} textAnchor="middle" fontFamily="monospace">304</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'El juego de apuestas de Sri Lanka. Apuesta por puntos, esconde una carta de triunfo y caza las jotas y los nueves con tu compañero.',
      controls: { touch: 'Toca − + para fijar la apuesta, luego Apostar o Paso. Toca una carta para jugarla', keyboard: '← → fijan la apuesta o eligen carta, Espacio apuesta o juega, ↓ pasa' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Apuestan con cautela y a menudo juegan al azar' },
        normal: { hint: 'Apuestan con calma y cuentan las cartas altas' },
        hard: { hint: 'Apuestan más fuerte y recuerdan quién no tiene un palo' },
      },
    },
  },
};

export default meta;
