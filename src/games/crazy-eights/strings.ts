import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (round: number, l: Difficulty): string => `Round ${round} · ${{ easy: 'easy', normal: 'normal', hard: 'hard' }[l]} players`,
  seats: ['You', 'Left', 'Right'],
  suits: ['spades', 'hearts', 'diamonds', 'clubs'],
  yourTurn: 'Your turn: match the suit or number',
  mustDraw: 'Nothing to play: tap the deck to draw',
  pickSuit: 'Choose the next suit',
  suitNamed: (seat: number, suit: string) => (seat === 0 ? `You chose ${suit}` : `${['You', 'Left', 'Right'][seat]} chose ${suit}`),
  passed: (seat: number) => (seat === 0 ? 'No cards left to draw: you pass' : `${['You', 'Left', 'Right'][seat]} passes`),
  cards: (n: number) => `${n} cards`,
  lastCard: 'Last card!',
  roundWon: (w: number, pts: number) => (w === 0 ? `You win the round: +${pts}` : `${['You', 'Left', 'Right'][w]} wins: +${pts}`),
  tapToContinue: 'Tap to deal the next round',
  final: 'Game over: first to 100',
  share: (pts: number, won: boolean) => `Crazy Eights: ${won ? 'won' : 'played'} with ${pts} points`,
};

const es: typeof en = {
  status: (round, l) => `Ronda ${round} · rivales ${{ easy: 'fáciles', normal: 'normales', hard: 'difíciles' }[l]}`,
  seats: ['Tú', 'Izquierda', 'Derecha'],
  suits: ['picas', 'corazones', 'diamantes', 'tréboles'],
  yourTurn: 'Tu turno: iguala el palo o el número',
  mustDraw: 'No puedes jugar: toca el mazo para robar',
  pickSuit: 'Elige el siguiente palo',
  suitNamed: (seat, suit) => (seat === 0 ? `Elegiste ${suit}` : `${['Tú', 'Izquierda', 'Derecha'][seat]} eligió ${suit}`),
  passed: (seat) => (seat === 0 ? 'No quedan cartas: pasas' : `${['Tú', 'Izquierda', 'Derecha'][seat]} pasa`),
  cards: (n) => `${n} cartas`,
  lastCard: '¡Última carta!',
  roundWon: (w, pts) => (w === 0 ? `Ganas la ronda: +${pts}` : `Gana ${['Tú', 'Izquierda', 'Derecha'][w]}: +${pts}`),
  tapToContinue: 'Toca para repartir otra ronda',
  final: 'Fin: el primero a 100',
  share: (pts, won) => `Ochos locos: ${won ? 'gané' : 'jugué'} con ${pts} puntos`,
};

// Chinese
const zh: typeof en = {
  status: (round, l) => `第 ${round} 轮 · ${{ easy: '简单', normal: '普通', hard: '困难' }[l]}对手`,
  seats: ['你', '左家', '右家'],
  suits: ['黑桃', '红桃', '方块', '梅花'],
  yourTurn: '你的回合：跟花色或点数',
  mustDraw: '没有可出的牌：点牌堆摸牌',
  pickSuit: '选择下一个花色',
  suitNamed: (seat, suit) => `${['你', '左家', '右家'][seat]}选了${suit}`,
  passed: (seat) => (seat === 0 ? '牌堆已空：你跳过' : `${['你', '左家', '右家'][seat]}跳过`),
  cards: (n) => `${n} 张`,
  lastCard: '最后一张！',
  roundWon: (w, pts) => `${['你', '左家', '右家'][w]}赢下这轮：+${pts}`,
  tapToContinue: '点击发下一轮牌',
  final: '游戏结束：先到 100 分',
  share: (pts, won) => `疯狂八点：${pts} 分${won ? '获胜' : ''}`,
};

export const STRINGS = { en, es, zh };
