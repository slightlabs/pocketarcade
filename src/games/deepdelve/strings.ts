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

// Chinese
const zh: typeof en = {
  foes: {
    rat: '老鼠', bat: '蝙蝠', slime: '史莱姆', skeleton: '骷髅', spider: '蜘蛛', orc: '兽人', wraith: '怨灵',
    golem: '石魔像', lich: '巫妖', wyrm: '余烬巨龙',
  },
  heroes: { warrior: '战士', rogue: '盗贼', seer: '先知' },
  relics: {
    ember: ['余烬之刃', '攻击 +2'],
    iron: ['铁皮', '防御 +1'],
    heart: ['心之石', '生命上限 +8'],
    fang: ['吸血獠牙', '每次击杀回复 2'],
    thorns: ['荆棘甲', '攻击者受到 2 点伤害'],
    lantern: ['明亮灯笼', '视野 +2 格'],
    coin: ['幸运币', '金币 +50%'],
    frost: ['霜之戒', '攻击可能冰冻敌人'],
    echo: ['回声护符', '攻击可能打两次'],
    tonic: ['强效药瓶', '药水回复 +50%'],
  },
  log: {
    enter: (f) => `第 ${f} 层。楼梯通向更深处…`,
    slain: (foe) => `${foe}倒下了。`,
    level: (l) => `${l} 级！你感觉更强了。`,
    bossDown: () => '守护者倒下，楼梯打开了。',
    sealed: () => '守护者还活着，楼梯被封住了。',
    relic: (name) => `你拿走了${name}。`,
    died: (foe) => `被${foe}击杀。`,
  },
  floor: (f) => `第 ${f}/15 层`,
  lv: (l) => `${l} 级`,
  potion: '药水',
  chest: '选择一件遗物',
  chestHint: '点一件，或按 1–3',
  resumed: (f) => `进度已恢复 · 第 ${f} 层`,
  won: '余烬巨龙被斩杀！',
  dead: '你的火把熄灭了',
  status: (f, hp, max, gold) => `第 ${f}/15 层 · ♥ ${hp}/${max} · ◆ ${gold}`,
  share: (won, f, score) => (won ? `PocketArcade 深渊探险 · 征服全部 15 层 · ${score} 分` : `PocketArcade 深渊探险 · 倒在第 ${f} 层 · ${score} 分`),
};

export const STRINGS = { en, es, zh };
