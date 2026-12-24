const en = {
  cpu: (n: number) => `CPU ${n}`,
  status: (hand: number, of: number, a: number, b: number) => `Hand ${hand}/${of} · Hands won ${a}–${b}`,
  hand: (n: number, of: number) => `Hand ${n}/${of}`,
  you: (n: number) => `You ${n}`,
  pts: (v: number) => `${v} ${v === 1 ? 'pt' : 'pts'}`,
  lowWins: '☾ LOW WINS',
  pickCard: (round: number) => `Round ${round} of 9 · pick a card`,
  pickLane: (card: number) => `Now tap a lane for your ${card}`,
  cpuLeft: (n: number, cards: string) => `The computer has ${n} cards left: ${cards}`,
  won: 'Hand won!',
  drawn: 'Hand drawn',
  lost: 'Hand lost',
  lanePoints: (a: number, b: number) => `Lane points ${a}–${b}`,
  match: (a: number, b: number, p: number) => `Match: hands ${a}–${b} · ${p} points`,
  nextHand: (n: number) => `Hand ${n} ›`,
  share: (a: number, b: number, p: number) => `PocketArcade Three Lanes · hands ${a}–${b} · ${p} points`,
};

const es: typeof en = {
  cpu: (n) => `CPU ${n}`,
  status: (hand, of, a, b) => `Mano ${hand}/${of} · Manos ganadas ${a}–${b}`,
  hand: (n, of) => `Mano ${n}/${of}`,
  you: (n) => `Tú ${n}`,
  pts: (v) => `${v} ${v === 1 ? 'pto' : 'ptos'}`,
  lowWins: '☾ GANA LA MENOR',
  pickCard: (round) => `Ronda ${round} de 9 · elige una carta`,
  pickLane: (card) => `Ahora toca un carril para tu ${card}`,
  cpuLeft: (n, cards) => `A la máquina le quedan ${n} cartas: ${cards}`,
  won: '¡Mano ganada!',
  drawn: 'Mano empatada',
  lost: 'Mano perdida',
  lanePoints: (a, b) => `Puntos de carril ${a}–${b}`,
  match: (a, b, p) => `Partida: manos ${a}–${b} · ${p} puntos`,
  nextHand: (n) => `Mano ${n} ›`,
  share: (a, b, p) => `PocketArcade Three Lanes · manos ${a}–${b} · ${p} puntos`,
};

// Chinese
const zh: typeof en = {
  cpu: (n) => `电脑 ${n}`,
  status: (hand, of, a, b) => `第 ${hand}/${of} 局 · 胜局 ${a}–${b}`,
  hand: (n, of) => `第 ${n}/${of} 局`,
  you: (n) => `你 ${n}`,
  pts: (v) => `${v} 分`,
  lowWins: '☾ 小者胜',
  pickCard: (round) => `第 ${round}/9 轮 · 选一张牌`,
  pickLane: (card) => `现在点一条路放 ${card}`,
  cpuLeft: (n, cards) => `电脑还有 ${n} 张牌：${cards}`,
  won: '本局获胜！',
  drawn: '本局平手',
  lost: '本局落败',
  lanePoints: (a, b) => `路分 ${a}–${b}`,
  match: (a, b, p) => `比赛：胜局 ${a}–${b} · ${p} 分`,
  nextHand: (n) => `第 ${n} 局 ›`,
  share: (a, b, p) => `PocketArcade 三路对决 · 胜局 ${a}–${b} · ${p} 分`,
};

export const STRINGS = { en, es, zh };
