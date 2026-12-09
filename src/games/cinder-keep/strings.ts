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

export const STRINGS = { en, es };
