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

export const STRINGS = { en, es };
