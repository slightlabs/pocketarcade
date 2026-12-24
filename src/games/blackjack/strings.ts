import type { Move, Result } from './logic';

const en = {
  status: (n: number, all: number): string => `Hand ${n} of ${all}`,
  chips: (n: number) => `${n} chips`,
  hand: (n: number, all: number) => `Hand ${n}/${all}`,
  dealer: 'Dealer',
  bust: 'Bust',
  bet: (n: number) => `bet ${n}`,
  placeBet: 'Place your bet',
  clear: 'Clear',
  deal: 'Deal',
  next: 'Next hand',
  finish: 'Finish',
  even: 'Even',
  hintButton: 'Hint',
  hint: (m: string) => `Basic strategy: ${m}`,
  moves: { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' } as Record<Move, string>,
  results: { blackjack: 'Blackjack!', win: 'Win', push: 'Push', lose: 'Lose', bust: 'Bust' } as Record<Result, string>,
  share: (chips: number, hands: number) => `Blackjack: ${chips} chips after ${hands} hands (started with 100)`,
};

const es: typeof en = {
  status: (n, all) => `Mano ${n} de ${all}`,
  chips: (n) => `${n} fichas`,
  hand: (n, all) => `Mano ${n}/${all}`,
  dealer: 'Crupier',
  bust: 'Pasado',
  bet: (n) => `apuesta ${n}`,
  placeBet: 'Haz tu apuesta',
  clear: 'Borrar',
  deal: 'Repartir',
  next: 'Otra mano',
  finish: 'Terminar',
  even: 'Empate',
  hintButton: 'Pista',
  hint: (m) => `Estrategia básica: ${m}`,
  moves: { hit: 'Pedir', stand: 'Plantarse', double: 'Doblar', split: 'Dividir' },
  results: { blackjack: '¡Blackjack!', win: 'Ganas', push: 'Empate', lose: 'Pierdes', bust: 'Pasado' },
  share: (chips, hands) => `Blackjack: ${chips} fichas tras ${hands} manos (empecé con 100)`,
};

// Chinese
const zh: typeof en = {
  status: (n, all) => `第 ${n}/${all} 手`,
  chips: (n) => `${n} 筹码`,
  hand: (n, all) => `第 ${n}/${all} 手`,
  dealer: '庄家',
  bust: '爆牌',
  bet: (n) => `下注 ${n}`,
  placeBet: '请下注',
  clear: '清除',
  deal: '发牌',
  next: '下一手',
  finish: '结束',
  even: '持平',
  hintButton: '提示',
  hint: (m) => `基本策略：${m}`,
  moves: { hit: '要牌', stand: '停牌', double: '加倍', split: '分牌' },
  results: { blackjack: '黑杰克！', win: '赢', push: '平局', lose: '输', bust: '爆牌' },
  share: (chips, hands) => `二十一点：${hands} 手后有 ${chips} 筹码（起始 100）`,
};

export const STRINGS = { en, es, zh };
