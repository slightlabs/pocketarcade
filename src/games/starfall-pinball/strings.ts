const en = {
  ball: (n: number, of: number) => `Ball ${n}/${of}`,
  mult: (m: number) => `×${m}`,
  hint: 'Hold to pull the plunger, let go to launch',
  hint2: 'Tap left or right side for the flippers',
  calls: {
    bank: 'Target bank cleared!',
    lanes: 'Lanes lit! Multiplier up',
    jackpot: 'JACKPOT!',
    saved: 'Ball saved!',
    extra: 'Extra ball!',
    drain: 'Drained',
    multiball: 'MULTIBALL!',
  } as Record<string, string>,
  over: 'Game over',
  status: (n: number, m: number) => `Ball ${n} · ×${m}`,
  share: (score: number) => `PocketArcade Starfall Pinball · ${score.toLocaleString('en')} points`,
};

const es: typeof en = {
  ball: (n, of) => `Bola ${n}/${of}`,
  mult: (m) => `×${m}`,
  hint: 'Mantén pulsado para tirar del lanzador, suelta para lanzar',
  hint2: 'Toca el lado izquierdo o derecho para las paletas',
  calls: {
    bank: '¡Dianas derribadas!',
    lanes: '¡Carriles encendidos! Multiplicador',
    jackpot: '¡JACKPOT!',
    saved: '¡Bola salvada!',
    extra: '¡Bola extra!',
    drain: 'Bola perdida',
    multiball: '¡MULTIBOLA!',
  },
  over: 'Fin de la partida',
  status: (n, m) => `Bola ${n} · ×${m}`,
  share: (score) => `PocketArcade Starfall Pinball · ${score.toLocaleString('es')} puntos`,
};

// Chinese
const zh: typeof en = {
  ball: (n, of) => `第 ${n}/${of} 球`,
  mult: (m) => `×${m}`,
  hint: '按住拉杆蓄力，松手发射',
  hint2: '点左侧或右侧控制挡板',
  calls: { bank: '靶组全清！', lanes: '通道全亮！倍数提升', jackpot: '大奖！', saved: '救回一球！', extra: '奖励一球！', drain: '落袋了', multiball: '多球！' },
  over: '游戏结束',
  status: (n, m) => `第 ${n} 球 · ×${m}`,
  share: (score) => `PocketArcade 星落弹珠台 · ${score.toLocaleString('en')} 分`,
};

export const STRINGS = { en, es, zh };
