const en = {
  stages: ['Coral Coast', 'Cloud Sea', 'Dune Wastes', 'Neon City', 'Starfall Rim'],
  stage: (n: number) => `Stage ${n}`,
  warning: 'WARNING · BOSS APPROACHING',
  clear: 'Stage clear!',
  pickTitle: 'Choose an upgrade',
  perks: {
    wing: ['Wingman', 'A drone flies beside you and fires'],
    bomb: ['Bomb bay', '+1 bomb, refilled every stage'],
    shield: ['Shield', 'Blocks one hit each stage'],
    magnet: ['Magnet', 'Pulls in medals and power-ups'],
    power: ['Overcharge', '+1 weapon power'],
    life: ['Spare ship', '+1 life'],
  } as Record<string, [string, string]>,
  bomb: 'BOMB',
  extra: 'Extra ship!',
  power: (n: number) => (n >= 5 ? 'MAX POWER' : `Power ${n}`),
  over: 'Game over',
  won: 'The skies are free!',
  hint: 'Drag anywhere to fly · you fire on your own',
  status: (s: number, l: number) => `Stage ${s} · ${l} ships`,
  share: (stage: number, score: number, won: boolean) => `PocketArcade Aether Wing · ${won ? 'cleared all 5 stages' : `reached stage ${stage}`} · ${score} points`,
};

const es: typeof en = {
  stages: ['Costa de Coral', 'Mar de Nubes', 'Dunas Baldías', 'Ciudad Neón', 'Borde Estelar'],
  stage: (n) => `Fase ${n}`,
  warning: 'ATENCIÓN · SE ACERCA EL JEFE',
  clear: '¡Fase superada!',
  pickTitle: 'Elige una mejora',
  perks: {
    wing: ['Escolta', 'Un dron vuela a tu lado y dispara'],
    bomb: ['Bodega de bombas', '+1 bomba, recargada en cada fase'],
    shield: ['Escudo', 'Bloquea un impacto por fase'],
    magnet: ['Imán', 'Atrae medallas y mejoras'],
    power: ['Sobrecarga', '+1 de potencia de fuego'],
    life: ['Nave de repuesto', '+1 vida'],
  },
  bomb: 'BOMBA',
  extra: '¡Nave extra!',
  power: (n) => (n >= 5 ? 'POTENCIA MÁX.' : `Potencia ${n}`),
  over: 'Fin de la partida',
  won: '¡Los cielos son libres!',
  hint: 'Arrastra en cualquier parte para volar · disparas solo',
  status: (s, l) => `Fase ${s} · ${l} naves`,
  share: (stage, score, won) => `PocketArcade Aether Wing · ${won ? 'superadas las 5 fases' : `llegó a la fase ${stage}`} · ${score} puntos`,
};

export const STRINGS = { en, es };
