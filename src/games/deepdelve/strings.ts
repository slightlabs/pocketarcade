import type { Foe, Hero, Relic } from './logic';

const en = {
  foes: {
    rat: 'rat', bat: 'bat', slime: 'slime', skeleton: 'skeleton', spider: 'spider', orc: 'orc', wraith: 'wraith',
    golem: 'Stone Golem', lich: 'Lich', wyrm: 'Ember Wyrm',
  } as Record<Foe, string>,
  heroes: { warrior: 'Warrior', rogue: 'Rogue', seer: 'Seer' } as Record<Hero, string>,
  relics: {
    ember: ['Ember Blade', '+2 attack'],
    iron: ['Iron Skin', '+1 defence'],
    heart: ['Heart Stone', '+8 max health'],
    fang: ['Vampire Fang', 'Heal 2 on each kill'],
    thorns: ['Thorn Mail', 'Attackers take 2 damage'],
    lantern: ['Bright Lantern', 'See 2 tiles further'],
    coin: ['Lucky Coin', '+50% gold'],
    frost: ['Frost Ring', 'Hits may freeze foes'],
    echo: ['Echo Charm', 'Hits may strike twice'],
    tonic: ['Tonic Flask', 'Potions heal 50% more'],
  } as Record<Relic, [string, string]>,
  log: {
    enter: (f: number) => `Floor ${f}. The stairs lead down…`,
    slain: (foe: string) => `The ${foe} falls.`,
    level: (l: number) => `Level ${l}! You feel stronger.`,
    bossDown: () => 'The guardian falls. The stairs open.',
    sealed: () => 'The stairs are sealed while the guardian lives.',
    relic: (name: string) => `You take the ${name}.`,
    died: (foe: string) => `Slain by the ${foe}.`,
  },
  floor: (f: number) => `Floor ${f}/15`,
  lv: (l: number) => `Lv ${l}`,
  potion: 'Potion',
  chest: 'Choose a relic',
  chestHint: 'Tap one, or press 1–3',
  resumed: (f: number) => `Run restored · floor ${f}`,
  won: 'The Ember Wyrm is slain!',
  dead: 'Your torch goes out',
  status: (f: number, hp: number, max: number, gold: number) => `Floor ${f}/15 · ♥ ${hp}/${max} · ◆ ${gold}`,
  share: (won: boolean, f: number, score: number) =>
    won ? `PocketArcade Deepdelve · conquered all 15 floors · ${score} points` : `PocketArcade Deepdelve · fell on floor ${f} · ${score} points`,
};

const es: typeof en = {
  foes: {
    rat: 'rata', bat: 'murciélago', slime: 'limo', skeleton: 'esqueleto', spider: 'araña', orc: 'orco', wraith: 'espectro',
    golem: 'Gólem de Piedra', lich: 'Liche', wyrm: 'Sierpe de Ascuas',
  },
  heroes: { warrior: 'Guerrero', rogue: 'Pícaro', seer: 'Vidente' },
  relics: {
    ember: ['Hoja de Ascuas', '+2 de ataque'],
    iron: ['Piel de Hierro', '+1 de defensa'],
    heart: ['Piedra Corazón', '+8 de vida máxima'],
    fang: ['Colmillo Vampiro', 'Cura 2 por cada baja'],
    thorns: ['Malla de Espinas', 'Quien te ataca recibe 2'],
    lantern: ['Farol Brillante', 'Ves 2 casillas más'],
    coin: ['Moneda de la Suerte', '+50% de oro'],
    frost: ['Anillo de Escarcha', 'Tus golpes pueden congelar'],
    echo: ['Amuleto Eco', 'Puedes golpear dos veces'],
    tonic: ['Frasco Tónico', 'Las pociones curan 50% más'],
  },
  log: {
    enter: (f) => `Piso ${f}. Las escaleras bajan…`,
    slain: (foe) => `Cae: ${foe}.`,
    level: (l) => `¡Nivel ${l}! Te sientes más fuerte.`,
    bossDown: () => 'El guardián cae. Las escaleras se abren.',
    sealed: () => 'Escaleras selladas: el guardián vive.',
    relic: (name) => `Tomas: ${name}.`,
    died: (foe) => `Te derrota: ${foe}.`,
  },
  floor: (f) => `Piso ${f}/15`,
  lv: (l) => `Nv ${l}`,
  potion: 'Poción',
  chest: 'Elige una reliquia',
  chestHint: 'Toca una, o pulsa 1–3',
  resumed: (f) => `Partida recuperada · piso ${f}`,
  won: '¡La Sierpe de Ascuas ha caído!',
  dead: 'Tu antorcha se apaga',
  status: (f, hp, max, gold) => `Piso ${f}/15 · ♥ ${hp}/${max} · ◆ ${gold}`,
  share: (won, f, score) =>
    won ? `PocketArcade Deepdelve · conquisté los 15 pisos · ${score} puntos` : `PocketArcade Deepdelve · caí en el piso ${f} · ${score} puntos`,
};

export const STRINGS = { en, es };
