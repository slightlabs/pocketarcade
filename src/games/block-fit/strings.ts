const en = {
  status: (lines: number, combo: number) => `Lines ${lines}${combo > 1 ? ` · Combo ×${combo}` : ''}`,
  combo: (n: number) => `Combo ×${n}!`,
  clear: 'Clear board!',
  lines: (n: number) => `Lines ${n}`,
  amazing: 'Amazing!',
  great: 'Great!',
};

const es: typeof en = {
  status: (lines, combo) => `Líneas ${lines}${combo > 1 ? ` · Combo ×${combo}` : ''}`,
  combo: (n) => `¡Combo ×${n}!`,
  clear: '¡Tablero limpio!',
  lines: (n) => `Líneas ${n}`,
  amazing: '¡Increíble!',
  great: '¡Genial!',
};

export const STRINGS = { en, es };
