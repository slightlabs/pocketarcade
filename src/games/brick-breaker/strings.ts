const en = {
  status: (level: number, lives: number) => `Level ${level} · Lives ${lives}`,
  launch: 'Tap or press Space to launch',
};

const es: typeof en = {
  status: (level, lives) => `Nivel ${level} · Vidas ${lives}`,
  launch: 'Toca o pulsa Espacio para lanzar',
};

export const STRINGS = { en, es };
