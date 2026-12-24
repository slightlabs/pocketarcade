const en = {
  score: 'Score',
  goal: 'Goal',
  status: (score: number, top: number) => `Score ${score} · top tile ${top}`,
  undo: '↶ Undo',
  won: (tile: number) => `You made ${tile}!`,
  keepGoing: 'Keep sliding for a higher score',
  scoreWord: 'Score',
  movesWord: 'moves',
  reached2048: 'Reached the 2048 tile',
  fellShort: 'Did not reach 2048 this run',
  share: (score: number, top: number) => `PocketArcade 2048 · score ${score}, top tile ${top}`,
};

const es: typeof en = {
  score: 'Puntos',
  goal: 'Meta',
  status: (score, top) => `Puntos ${score} · ficha ${top}`,
  undo: '↶ Deshacer',
  won: (tile) => `¡Lograste la ficha ${tile}!`,
  keepGoing: 'Sigue deslizando para más puntos',
  scoreWord: 'Puntos',
  movesWord: 'movimientos',
  reached2048: 'Llegaste a la ficha 2048',
  fellShort: 'No llegaste a 2048 esta partida',
  share: (score, top) => `PocketArcade 2048 · ${score} puntos, ficha ${top}`,
};

// Chinese
const zh: typeof en = {
  score: '得分',
  goal: '目标',
  status: (score, top) => `得分 ${score} · 最大方块 ${top}`,
  undo: '↶ 撤销',
  won: (tile) => `你拼出了 ${tile}！`,
  keepGoing: '继续滑动，冲击更高分',
  scoreWord: '得分',
  movesWord: '步',
  reached2048: '拼出了 2048',
  fellShort: '这局没有拼到 2048',
  share: (score, top) => `PocketArcade 2048 · 得分 ${score}，最大方块 ${top}`,
};

export const STRINGS = { en, es, zh };
