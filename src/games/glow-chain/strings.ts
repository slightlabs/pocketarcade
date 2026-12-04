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

export const STRINGS = { en, es };
