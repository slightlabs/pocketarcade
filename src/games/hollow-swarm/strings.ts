import type { UpgradeId } from './logic';

const en = {
  up: {
    bolt: ['Star Bolt', 'Fires at the nearest foe; more bolts and pierce'],
    orbit: ['Moon Blades', 'Blades circle you and knock foes back'],
    nova: ['Nova', 'A ring of light bursts from you'],
    chain: ['Arc', 'Lightning leaps from foe to foe'],
    comet: ['Comet', 'Stars fall on the swarm'],
    might: ['Might', '+15% damage'],
    haste: ['Haste', 'Weapons recharge 8% faster'],
    swift: ['Swift', '+10% move speed'],
    magnet: ['Lodestone', 'Pick up gems from further away'],
    vigor: ['Vigor', '+20 max health and regeneration'],
    armor: ['Carapace', 'Take 2 less damage per hit'],
    mend: ['Mend', 'Restore all health'],
  } as Record<UpgradeId, [string, string]>,
  levelUp: 'Level up!',
  pick: 'Tap one, or press 1–3',
  lv: (n: number) => `Lv ${n}`,
  newW: 'New',
  boss: 'The Hollow Maw rises',
  ring: 'They surround you!',
  won: 'You outlasted the swarm!',
  dead: 'The swarm takes you',
  status: (time: string, lv: number, kills: number) => `${time} · Lv ${lv} · ${kills} slain`,
  share: (won: boolean, time: string, kills: number, score: number) =>
    won ? `PocketArcade Hollow Swarm · survived all 15:00 · ${kills} slain · ${score} points` : `PocketArcade Hollow Swarm · lasted ${time} · ${kills} slain · ${score} points`,
  move: 'Drag anywhere to move',
};

const es: typeof en = {
  up: {
    bolt: ['Rayo Estelar', 'Dispara al enemigo más cercano; más rayos y perforación'],
    orbit: ['Hojas Lunares', 'Giran a tu alrededor y empujan'],
    nova: ['Nova', 'Un anillo de luz estalla desde ti'],
    chain: ['Arco', 'El rayo salta de enemigo en enemigo'],
    comet: ['Cometa', 'Caen estrellas sobre el enjambre'],
    might: ['Fuerza', '+15% de daño'],
    haste: ['Prisa', 'Las armas recargan un 8% antes'],
    swift: ['Veloz', '+10% de velocidad'],
    magnet: ['Imán', 'Recoges gemas desde más lejos'],
    vigor: ['Vigor', '+20 de vida máxima y regeneración'],
    armor: ['Caparazón', 'Recibes 2 menos por golpe'],
    mend: ['Curar', 'Recupera toda la vida'],
  },
  levelUp: '¡Subes de nivel!',
  pick: 'Toca una, o pulsa 1–3',
  lv: (n) => `Nv ${n}`,
  newW: 'Nueva',
  boss: 'Surge la Fauce Hueca',
  ring: '¡Te rodean!',
  won: '¡Resististe al enjambre!',
  dead: 'El enjambre te alcanza',
  status: (time, lv, kills) => `${time} · Nv ${lv} · ${kills} caídos`,
  share: (won, time, kills, score) =>
    won ? `PocketArcade Hollow Swarm · sobreviví los 15:00 · ${kills} caídos · ${score} puntos` : `PocketArcade Hollow Swarm · aguanté ${time} · ${kills} caídos · ${score} puntos`,
  move: 'Arrastra en cualquier parte para moverte',
};

export const STRINGS = { en, es };
