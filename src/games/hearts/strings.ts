import type { Difficulty } from '../shared/difficulty';
import type { PassDir } from './logic';

const en = {
  status: (hand: number, l: Difficulty): string => `Hand ${hand} · ${{ easy: 'easy', normal: 'normal', hard: 'hard' }[l]} players`,
  seats: ['You', 'West', 'North', 'East'],
  passPrompt: (d: PassDir) => `Pick three cards to pass ${d === 'across' ? 'across' : `to the ${d}`}`,
  passButton: (d: PassDir, n: number) => (n === 3 ? `Pass ${d === 'left' ? '←' : d === 'right' ? '→' : '↑'}` : `${n} of 3 picked`),
  yourLead: 'Your lead',
  yourTurn: 'Your turn',
  broken: 'Hearts are broken',
  handOver: (n: number) => `Hand ${n} scores`,
  moon: (who: string) => (who === 'You' ? 'You shot the moon!' : `${who} shot the moon!`),
  tapToContinue: 'Tap to deal the next hand',
  final: 'Game over: lowest score wins',
  share: (place: number, pts: number) => `Hearts: finished ${['1st', '2nd', '3rd', '4th'][place - 1]} with ${pts} points`,
};

const es: typeof en = {
  status: (hand, l) => `Mano ${hand} · rivales ${{ easy: 'fáciles', normal: 'normales', hard: 'difíciles' }[l]}`,
  seats: ['Tú', 'Oeste', 'Norte', 'Este'],
  passPrompt: (d) => `Elige tres cartas para pasar ${d === 'left' ? 'a la izquierda' : d === 'right' ? 'a la derecha' : 'enfrente'}`,
  passButton: (d, n) => (n === 3 ? `Pasar ${d === 'left' ? '←' : d === 'right' ? '→' : '↑'}` : `${n} de 3 elegidas`),
  yourLead: 'Sales tú',
  yourTurn: 'Tu turno',
  broken: 'Ya se han jugado corazones',
  handOver: (n) => `Puntos de la mano ${n}`,
  moon: (who) => (who === 'Tú' ? '¡Te llevaste todo!' : `¡${who} se llevó todo!`),
  tapToContinue: 'Toca para repartir otra mano',
  final: 'Fin: gana la puntuación más baja',
  share: (place, pts) => `Corazones: quedé ${place}.º con ${pts} puntos`,
};

// Chinese
const zh: typeof en = {
  status: (hand, l) => `第 ${hand} 手 · ${{ easy: '简单', normal: '普通', hard: '困难' }[l]}对手`,
  seats: ['你', '西家', '北家', '东家'],
  passPrompt: (d) => `选三张牌传给${d === 'across' ? '对家' : d === 'left' ? '左家' : '右家'}`,
  passButton: (d, n) => (n === 3 ? `传牌 ${d === 'left' ? '←' : d === 'right' ? '→' : '↑'}` : `已选 ${n}/3`),
  yourLead: '你先出',
  yourTurn: '你的回合',
  broken: '红心已破',
  handOver: (n) => `第 ${n} 手得分`,
  moon: (who) => `${who}全收了！`,
  tapToContinue: '点击发下一手牌',
  final: '游戏结束：分数最低者胜',
  share: (place, pts) => `红心大战：第 ${place} 名，${pts} 分`,
};

export const STRINGS = { en, es, zh };
