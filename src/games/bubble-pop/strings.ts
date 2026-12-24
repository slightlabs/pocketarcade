const en = {
  status: (level: number, left: number) => `Level ${level} · Ceiling drops in ${left}`,
  clear: 'Board clear!',
  next: 'Next · tap to swap',
};

const es: typeof en = {
  status: (level, left) => `Nivel ${level} · El techo baja en ${left}`,
  clear: '¡Tablero limpio!',
  next: 'Siguiente · toca para cambiar',
};

// Chinese
const zh: typeof en = {
  status: (level, left) => `第 ${level} 关 · 再 ${left} 次顶板下降`,
  clear: '全部清空！',
  next: '下一个 · 点击交换',
};

export const STRINGS = { en, es, zh };
