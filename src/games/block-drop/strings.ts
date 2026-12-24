const en = {
  next: 'NEXT',
  hold: 'HOLD',
  used: 'used',
  score: 'SCORE',
  level: 'LEVEL',
  lines: 'LINES',
  status: (level: number, lines: number) => `Level ${level} · ${lines} lines`,
  hint: 'Swipe or arrows to move · tap or Space to drop',
  clearNames: ['Single', 'Double', 'Triple', 'TETRIS!'],
  clear: 'Clear!',
};

const es: typeof en = {
  next: 'SIGUIENTE',
  hold: 'RESERVA',
  used: 'usada',
  score: 'PUNTOS',
  level: 'NIVEL',
  lines: 'LÍNEAS',
  status: (level, lines) => `Nivel ${level} · ${lines} líneas`,
  hint: 'Desliza o usa las flechas · toca o Espacio para soltar',
  clearNames: ['Simple', 'Doble', 'Triple', '¡TETRIS!'],
  clear: '¡Limpia!',
};

// Chinese
const zh: typeof en = {
  next: '下一个',
  hold: '暂存',
  used: '已用',
  score: '得分',
  level: '等级',
  lines: '行数',
  status: (level, lines) => `等级 ${level} · ${lines} 行`,
  hint: '滑动或方向键移动 · 点击或空格落下',
  clearNames: ['消一行', '消两行', '消三行', '四行全消！'],
  clear: '全部清空！',
};

export const STRINGS = { en, es, zh };
