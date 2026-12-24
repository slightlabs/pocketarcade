const en = {
  courses: ['Meadow Links', 'Sandy Cove', 'Crystal Caves'],
  hole: (n: number, par: number) => `Hole ${n} · Par ${par}`,
  strokes: (n: number) => `Strokes ${n}`,
  vsPar: (d: number) => (d === 0 ? 'Even' : d > 0 ? `+${d}` : `${d}`),
  result: { ace: 'Hole in one!', eagle: 'Eagle!', birdie: 'Birdie!', par: 'Par', bogey: 'Bogey', double: 'Double bogey', over: 'Picked up' } as Record<string, string>,
  splash: 'Splash! +1 stroke',
  hint: 'Drag back anywhere to aim and set power, then let go',
  card: 'Scorecard',
  next: '▶ Next hole',
  finish: '▶ Finish the round',
  total: (s: number, d: string) => `Total ${s} (${d})`,
  status: (n: number, d: string) => `Hole ${n}/18 · ${d}`,
  share: (s: number, d: string, score: number) => `PocketArcade Fairway Isles · 18 holes in ${s} (${d}) · ${score} points`,
};

const es: typeof en = {
  courses: ['Campo del Prado', 'Cala Arenosa', 'Cuevas de Cristal'],
  hole: (n, par) => `Hoyo ${n} · Par ${par}`,
  strokes: (n) => `Golpes ${n}`,
  vsPar: (d) => (d === 0 ? 'Par' : d > 0 ? `+${d}` : `${d}`),
  result: { ace: '¡Hoyo en uno!', eagle: '¡Eagle!', birdie: '¡Birdie!', par: 'Par', bogey: 'Bogey', double: 'Doble bogey', over: 'Recogida' },
  splash: '¡Al agua! +1 golpe',
  hint: 'Arrastra hacia atrás en cualquier parte para apuntar y dar fuerza, y suelta',
  card: 'Tarjeta',
  next: '▶ Siguiente hoyo',
  finish: '▶ Terminar la vuelta',
  total: (s, d) => `Total ${s} (${d})`,
  status: (n, d) => `Hoyo ${n}/18 · ${d}`,
  share: (s, d, score) => `PocketArcade Fairway Isles · 18 hoyos en ${s} (${d}) · ${score} puntos`,
};

// Chinese
const zh: typeof en = {
  courses: ['草地球场', '沙湾', '水晶洞'],
  hole: (n, par) => `第 ${n} 洞 · 标准 ${par} 杆`,
  strokes: (n) => `杆数 ${n}`,
  vsPar: (d) => (d === 0 ? '平' : d > 0 ? `+${d}` : `${d}`),
  result: { ace: '一杆进洞！', eagle: '老鹰！', birdie: '小鸟！', par: '标准杆', bogey: '柏忌', double: '双柏忌', over: '放弃此洞' },
  splash: '落水！+1 杆',
  hint: '在任意处向后拖动瞄准并设力度，然后松手',
  card: '记分卡',
  next: '▶ 下一洞',
  finish: '▶ 完成本轮',
  total: (s, d) => `总杆 ${s}（${d}）`,
  status: (n, d) => `第 ${n}/18 洞 · ${d}`,
  share: (s, d, score) => `PocketArcade 球道群岛 · 18 洞 ${s} 杆（${d}）· ${score} 分`,
};

export const STRINGS = { en, es, zh };
