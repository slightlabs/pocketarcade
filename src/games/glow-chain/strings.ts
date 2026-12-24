const en = {
  status: (level: number, chain: number) => `Level ${level} · Best chain ×${chain}`,
  next: 'Next',
  level: (n: number) => `Level ${n}`,
  chain: (n: number) => `Chain ×${n}!`,
};

const es: typeof en = {
  status: (level, chain) => `Nivel ${level} · Mejor cadena ×${chain}`,
  next: 'Sigue',
  level: (n) => `Nivel ${n}`,
  chain: (n) => `¡Cadena ×${n}!`,
};

// Chinese
const zh: typeof en = {
  status: (level, chain) => `等级 ${level} · 最长连锁 ×${chain}`,
  next: '下一个',
  level: (n) => `等级 ${n}`,
  chain: (n) => `连锁 ×${n}！`,
};

export const STRINGS = { en, es, zh };
