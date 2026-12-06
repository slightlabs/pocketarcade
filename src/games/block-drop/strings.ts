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

export const STRINGS = { en, es };
