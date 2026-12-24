import type { Suits } from './logic';

const en = {
  status: (suits: Suits, runs: number): string => `${suits} suit${suits === 1 ? '' : 's'} · ${runs}/8 runs`,
  runs: (n: number) => `${n} of 8 runs`,
  undo: 'Undo',
  win: 'You win!',
  noMoves: 'No moves left',
  stuckHelp: 'Undo to try again, or tap here to finish',
  fillFirst: 'Fill every column before dealing',
  share: (suits: Suits, runs: number, score: number) => `Spider (${suits} suit${suits === 1 ? '' : 's'}): ${runs === 8 ? 'cleared!' : `${runs} of 8 runs`} · ${score} points`,
};

const es: typeof en = {
  status: (suits, runs) => `${suits} palo${suits === 1 ? '' : 's'} · ${runs}/8 escaleras`,
  runs: (n) => `${n} de 8 escaleras`,
  undo: 'Deshacer',
  win: '¡Ganaste!',
  noMoves: 'Sin movimientos',
  stuckHelp: 'Deshaz para reintentar, o toca aquí para terminar',
  fillFirst: 'Llena todas las columnas antes de repartir',
  share: (suits, runs, score) => `Araña (${suits} palo${suits === 1 ? '' : 's'}): ${runs === 8 ? '¡completada!' : `${runs} de 8 escaleras`} · ${score} puntos`,
};

// Chinese
const zh: typeof en = {
  status: (suits, runs) => `${suits} 种花色 · ${runs}/8 组`,
  runs: (n) => `${n}/8 组`,
  undo: '撤销',
  win: '你赢了！',
  noMoves: '无路可走了',
  stuckHelp: '撤销再试，或点这里结束',
  fillFirst: '发牌前每一列都要有牌',
  share: (suits, runs, score) => `蜘蛛纸牌（${suits} 种花色）：${runs === 8 ? '全部收走！' : `${runs}/8 组`} · ${score} 分`,
};

export const STRINGS = { en, es, zh };
