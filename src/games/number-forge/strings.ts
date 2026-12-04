const en = {
  round: (n: number, of: number) => `Round ${n} of ${of}`,
  dailyRound: (n: number, of: number) => `Daily · round ${n} of ${of}`,
  target: 'TARGET',
  bullseye: 'Bullseye!',
  closest: (best: number, away: number) => `Closest so far: ${best} (${away} away)`,
  notWhole: (a: number, b: number) => `${a} ÷ ${b} isn't a whole number`,
  leavesNothing: (a: number, b: number) => `${a} − ${b} would leave nothing`,
  pickFirst: 'Pick a number first',
  pickOp: (a: number) => `${a} … now pick + − × or ÷`,
  pickAnother: (a: number, op: string) => `${a} ${op} … now pick another number`,
  howTo: 'Tap a number, an operation, then another number',
  undo: '↶ Undo',
  restart: '⟲ Restart',
  done: 'Done ✓',
  away: (best: number, away: number) => `${best} — ${away} away`,
  points: (p: number) => `+${p} points`,
  yourWay: 'Your way:',
  oneWay: (target: number) => `One way to make ${target}:`,
  nextRound: 'Next round',
  finish: 'Finish',
  pointsLabel: 'Points',
  bullseyes: (hit: number, rounds: number, games: number) =>
    `Bullseyes over your last ${games} games: ${hit} of ${rounds} rounds (${Math.round((hit / rounds) * 100)}%).`,
};

const es: typeof en = {
  round: (n, of) => `Ronda ${n} de ${of}`,
  dailyRound: (n, of) => `Diaria · ronda ${n} de ${of}`,
  target: 'OBJETIVO',
  bullseye: '¡En el blanco!',
  closest: (best, away) => `Lo más cerca: ${best} (a ${away})`,
  notWhole: (a, b) => `${a} ÷ ${b} no da un número entero`,
  leavesNothing: (a, b) => `${a} − ${b} daría cero`,
  pickFirst: 'Elige primero un número',
  pickOp: (a) => `${a} … ahora elige + − × o ÷`,
  pickAnother: (a, op) => `${a} ${op} … ahora elige otro número`,
  howTo: 'Toca un número, una operación y otro número',
  undo: '↶ Deshacer',
  restart: '⟲ Reiniciar',
  done: 'Listo ✓',
  away: (best, away) => `${best}: a ${away} del objetivo`,
  points: (p) => `+${p} puntos`,
  yourWay: 'Tu solución:',
  oneWay: (target) => `Una forma de llegar a ${target}:`,
  nextRound: 'Siguiente ronda',
  finish: 'Terminar',
  pointsLabel: 'Puntos',
  bullseyes: (hit, rounds, games) =>
    `En el blanco en tus últimas ${games} partidas: ${hit} de ${rounds} rondas (${Math.round((hit / rounds) * 100)} %).`,
};

export const STRINGS = { en, es };
export type Strings = typeof en;
