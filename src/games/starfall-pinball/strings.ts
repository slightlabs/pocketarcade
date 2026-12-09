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

export const STRINGS = { en, es };
