import type { Perk, TowerKind } from './logic';

const en = {
  towers: { archer: 'Archers', brazier: 'Brazier', ballista: 'Ballista' } as Record<TowerKind, string>,
  slots: ['South-east', 'South-west', 'North-west', 'North-east'],
  perks: { sword: 'Sword', armor: 'Armour', burst: 'Ember Burst' } as Record<Perk, string>,
  day: (n: number) => `Day ${n} · prepare for night ${n}`,
  start: (n: number) => `▶ Start night ${n}`,
  night: (n: number, of: number) => `Night ${n}/${of}`,
  repairWalls: (c: number) => (c ? `Repair walls ◆${c}` : 'Walls are sound'),
  repairKeep: (c: number) => (c ? `Repair keep ◆${c}` : 'Keep is sound'),
  upgrade: (lv: number, c: number) => (Number.isFinite(c) ? `Level ${lv} → ◆${c}` : `Level ${lv} · max`),
  perk: (name: string, c: number) => (Number.isFinite(c) ? `${name} ◆${c}` : `${name} ✓`),
  keep: 'Keep',
  burst: 'Burst',
  boss: 'The Ash Giant comes!',
  dawn: (g: number) => `Dawn breaks. +◆${g}`,
  down: 'You fall… back in a moment',
  wallDown: 'A wall is breached!',
  won: 'Ten nights held. The keep stands!',
  lost: 'The keep has fallen',
  hint: 'Drag to move · you strike on your own',
  status: (n: number, keep: number, gold: number) => `Night ${n}/10 · Keep ${keep} · ◆ ${gold}`,
  share: (won: boolean, n: number, score: number) =>
    won ? `PocketArcade Cinder Keep · held all ten nights · ${score} points` : `PocketArcade Cinder Keep · fell on night ${n} · ${score} points`,
};

const es: typeof en = {
  towers: { archer: 'Arqueros', brazier: 'Brasero', ballista: 'Balista' },
  slots: ['Sureste', 'Suroeste', 'Noroeste', 'Noreste'],
  perks: { sword: 'Espada', armor: 'Armadura', burst: 'Estallido' },
  day: (n) => `Día ${n} · prepárate para la noche ${n}`,
  start: (n) => `▶ Empezar la noche ${n}`,
  night: (n, of) => `Noche ${n}/${of}`,
  repairWalls: (c) => (c ? `Reparar murallas ◆${c}` : 'Murallas intactas'),
  repairKeep: (c) => (c ? `Reparar torre ◆${c}` : 'Torre intacta'),
  upgrade: (lv, c) => (Number.isFinite(c) ? `Nivel ${lv} → ◆${c}` : `Nivel ${lv} · máx`),
  perk: (name, c) => (Number.isFinite(c) ? `${name} ◆${c}` : `${name} ✓`),
  keep: 'Torre',
  burst: 'Estallido',
  boss: '¡Llega el Gigante de Ceniza!',
  dawn: (g) => `Amanece. +◆${g}`,
  down: 'Caes… vuelves en un momento',
  wallDown: '¡Han abierto una brecha!',
  won: 'Diez noches resistidas. ¡La torre sigue en pie!',
  lost: 'La torre ha caído',
  hint: 'Arrastra para moverte · golpeas solo',
  status: (n, keep, gold) => `Noche ${n}/10 · Torre ${keep} · ◆ ${gold}`,
  share: (won, n, score) =>
    won ? `PocketArcade Cinder Keep · resistí las diez noches · ${score} puntos` : `PocketArcade Cinder Keep · caí en la noche ${n} · ${score} puntos`,
};

// Chinese
const zh: typeof en = {
  towers: { archer: '箭塔', brazier: '火盆', ballista: '弩炮' },
  slots: ['东南', '西南', '西北', '东北'],
  perks: { sword: '剑', armor: '盔甲', burst: '余烬爆发' },
  day: (n) => `第 ${n} 天 · 准备迎接第 ${n} 夜`,
  start: (n) => `▶ 开始第 ${n} 夜`,
  night: (n, of) => `第 ${n}/${of} 夜`,
  repairWalls: (c) => (c ? `修城墙 ◆${c}` : '城墙完好'),
  repairKeep: (c) => (c ? `修主堡 ◆${c}` : '主堡完好'),
  upgrade: (lv, c) => (Number.isFinite(c) ? `${lv} 级 → ◆${c}` : `${lv} 级 · 满级`),
  perk: (name, c) => (Number.isFinite(c) ? `${name} ◆${c}` : `${name} ✓`),
  keep: '主堡',
  burst: '爆发',
  boss: '灰烬巨人来了！',
  dawn: (g) => `天亮了。+◆${g}`,
  down: '你倒下了…马上回来',
  wallDown: '城墙被攻破！',
  won: '守住了十个夜晚，城堡屹立不倒！',
  lost: '主堡陷落了',
  hint: '拖动移动 · 自动攻击',
  status: (n, keep, gold) => `第 ${n}/10 夜 · 主堡 ${keep} · ◆ ${gold}`,
  share: (won, n, score) => (won ? `PocketArcade 灰烬城堡 · 守住全部十夜 · ${score} 分` : `PocketArcade 灰烬城堡 · 第 ${n} 夜陷落 · ${score} 分`),
};

export const STRINGS = { en, es, zh };
