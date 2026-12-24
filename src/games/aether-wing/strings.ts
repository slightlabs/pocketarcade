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

// Chinese
const zh: typeof en = {
  stages: ['珊瑚海岸', '云海', '沙丘荒原', '霓虹城', '星落边缘'],
  stage: (n) => `第 ${n} 关`,
  warning: '警告 · 首领接近',
  clear: '过关！',
  pickTitle: '选择一项升级',
  perks: {
    wing: ['僚机', '一架无人机伴飞并开火'],
    bomb: ['炸弹舱', '炸弹 +1，每关补满'],
    shield: ['护盾', '每关抵挡一次攻击'],
    magnet: ['磁铁', '吸引勋章和道具'],
    power: ['过载', '武器威力 +1'],
    life: ['备用机', '生命 +1'],
  },
  bomb: '炸弹',
  extra: '额外战机！',
  power: (n) => (n >= 5 ? '威力全满' : `威力 ${n}`),
  over: '游戏结束',
  won: '天空自由了！',
  hint: '在任意处拖动飞行 · 自动开火',
  status: (s, l) => `第 ${s} 关 · ${l} 架`,
  share: (stage, score, won) => `PocketArcade 以太之翼 · ${won ? '通过全部 5 关' : `打到第 ${stage} 关`} · ${score} 分`,
};

export const STRINGS = { en, es, zh };
