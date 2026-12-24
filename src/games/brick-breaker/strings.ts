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

// Chinese
const zh: typeof en = {
  status: (level, lives) => `第 ${level} 关 · 生命 ${lives}`,
  launch: '点击或按空格发球',
  level: (n, world) => `第 ${n} 关 · ${world}`,
  worlds: ['夜空', '星云', '珊瑚礁', '熔炉', '堡垒'],
};

export const STRINGS = { en, es, zh };
