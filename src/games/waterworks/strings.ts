import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: '5×5 pipes', normal: '7×7 pipes', hard: '9×9 pipes' })[l],
  goal: 'Turn the pipes so water reaches every tile',
  solved: 'Water everywhere!',
  turns: (n: number) => `${n} turn${n === 1 ? '' : 's'}`,
  flow: (wet: number, all: number) => `${wet}/${all} flowing`,
  hint: 'Hint',
  share: (l: Difficulty, turns: number, par: number, hints: number) =>
    `Waterworks ${{ easy: '5×5', normal: '7×7', hard: '9×9' }[l]}: ${turns} turns (par ${par})${hints ? `, ${hints} hint${hints === 1 ? '' : 's'}` : ''}`,
};

const es: typeof en = {
  status: (l) => ({ easy: 'Tuberías 5×5', normal: 'Tuberías 7×7', hard: 'Tuberías 9×9' })[l],
  goal: 'Gira las tuberías para que el agua llegue a todas',
  solved: '¡Agua por todas partes!',
  turns: (n) => `${n} giro${n === 1 ? '' : 's'}`,
  flow: (wet, all) => `${wet}/${all} con agua`,
  hint: 'Pista',
  share: (l, turns, par, hints) =>
    `Fontanería ${{ easy: '5×5', normal: '7×7', hard: '9×9' }[l]}: ${turns} giros (par ${par})${hints ? `, ${hints} pista${hints === 1 ? '' : 's'}` : ''}`,
};

export const STRINGS = { en, es };
