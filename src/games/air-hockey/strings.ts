const en = {
  status: (n: number) => `First to ${n} goals`,
  youScore: 'Goal!',
  cpuScores: 'Computer scores',
  goal: 'Goal!',
  faceoff: 'Faceoff',
  youWin: 'You win!',
  cpuWins: 'The computer wins',
  sideWins: (side: 0 | 1): string => (side === 0 ? 'Red wins!' : 'Teal wins!'),
  share: (a: number, b: number, cpu: boolean, won: boolean) =>
    cpu ? `Air Hockey: ${won ? 'beat' : 'lost to'} the computer ${a}–${b}` : `Air Hockey: ${a}–${b}`,
};

const es: typeof en = {
  status: (n) => `Gana quien marque ${n}`,
  youScore: '¡Gol!',
  cpuScores: 'Gol del ordenador',
  goal: '¡Gol!',
  faceoff: 'Saque neutral',
  youWin: '¡Ganas!',
  cpuWins: 'Gana el ordenador',
  sideWins: (side) => (side === 0 ? '¡Gana rojo!' : '¡Gana turquesa!'),
  share: (a, b, cpu, won) => (cpu ? `Hockey de aire: ${won ? 'gané' : 'perdí'} contra el ordenador ${a}–${b}` : `Hockey de aire: ${a}–${b}`),
};

export const STRINGS = { en, es };
