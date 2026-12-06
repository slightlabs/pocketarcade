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

export const STRINGS = { en, es };
