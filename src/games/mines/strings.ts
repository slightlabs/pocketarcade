const en = {
  status: (n: number) => `Mines ${n}`,
  cleared: 'Cleared!',
  boom: 'Boom!',
  flag: '⚑ Flag',
  dig: '⛏ Dig',
  start: 'Tap any cell to start. Hold to flag.',
};

const es: typeof en = {
  status: (n) => `Minas ${n}`,
  cleared: '¡Despejado!',
  boom: '¡Bum!',
  flag: '⚑ Bandera',
  dig: '⛏ Cavar',
  start: 'Toca una casilla para empezar. Mantén para marcar.',
};

export const STRINGS = { en, es };
