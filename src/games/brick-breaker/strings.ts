const en = {
  status: (level: number, lives: number) => `Level ${level} · Lives ${lives}`,
  launch: 'Tap or press Space to launch',
  level: (n: number, world: string) => `Level ${n} · ${world}`,
  worlds: ['Night Sky', 'Nebula', 'Reef', 'Forge', 'Fortress'],
};

const es: typeof en = {
  status: (level, lives) => `Nivel ${level} · Vidas ${lives}`,
  launch: 'Toca o pulsa Espacio para lanzar',
  level: (n, world) => `Nivel ${n} · ${world}`,
  worlds: ['Cielo nocturno', 'Nebulosa', 'Arrecife', 'Forja', 'Fortaleza'],
};

export const STRINGS = { en, es };
