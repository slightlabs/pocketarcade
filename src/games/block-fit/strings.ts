const en = {
  chained: (n: number) => `Combo ×${n}`,
  status: (lines: number, combo: number) => `Lines ${lines}${combo > 1 ? ` · Combo ×${combo}` : ''}`,
  combo: (n: number) => `Combo ×${n}!`,
  clear: 'Clear board!',
  lines: (n: number) => `Lines ${n}`,
  amazing: 'Amazing!',
  great: 'Great!',
};

const es: typeof en = {
  chained: (n) => `Combo ×${n}`,
  status: (lines, combo) => `Líneas ${lines}${combo > 1 ? ` · Combo ×${combo}` : ''}`,
  combo: (n) => `¡Combo ×${n}!`,
  clear: '¡Tablero limpio!',
  lines: (n) => `Líneas ${n}`,
  amazing: '¡Increíble!',
  great: '¡Genial!',
};

// Chinese
const zh: typeof en = {
  chained: (n) => `连击 ×${n}`,
  status: (lines, combo) => `消行 ${lines}${combo > 1 ? ` · 连击 ×${combo}` : ''}`,
  combo: (n) => `连击 ×${n}！`,
  clear: '清空棋盘！',
  lines: (n) => `${n} 行`,
  amazing: '太棒了！',
  great: '真不错！',
};

export const STRINGS = { en, es, zh };
