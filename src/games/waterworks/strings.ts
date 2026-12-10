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
  shareDaily: (day: string, turns: number, par: number, hints: number) => `Waterworks daily ${day}: ${turns} turns (par ${par})${hints ? `, ${hints} hint${hints === 1 ? '' : 's'}` : ''}`,
  title: 'Waterworks',
  packs: (s: number, n: number) => `⭐ Pipe Packs · ${s}/${n}`,
  packsHint: 'Thirty boards in three packs, with gaps to pipe around',
  quick: '▶ Quick board',
  quickHint: 'One random board at your chosen size',
  packsTitle: 'Pipe Packs',
  packStatus: (s: number) => `Pipe Packs ★ ${s}`,
  packNames: ['Garden taps', 'Town mains', 'City works'],
  levelPar: (n: number, par: number) => `Board ${n} · par ${par}`,
  dailyTitle: 'Daily board',
  dailyStatus: 'Daily board',
  cleared: 'Water everywhere!',
  next: '▶ Next board',
  again: '↻ Play again',
  map: '☰ Packs',
  back: '‹ Back',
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
  shareDaily: (day, turns, par, hints) => `Fontanería del día ${day}: ${turns} giros (par ${par})${hints ? `, ${hints} pista${hints === 1 ? '' : 's'}` : ''}`,
  title: 'Fontanería',
  packs: (s, n) => `⭐ Lotes de tuberías · ${s}/${n}`,
  packsHint: 'Treinta tableros en tres lotes, con huecos que rodear',
  quick: '▶ Tablero rápido',
  quickHint: 'Un tablero al azar del tamaño que elijas',
  packsTitle: 'Lotes de tuberías',
  packStatus: (s) => `Lotes ★ ${s}`,
  packNames: ['Grifos del jardín', 'Red del pueblo', 'Obras de la ciudad'],
  levelPar: (n, par) => `Tablero ${n} · par ${par}`,
  dailyTitle: 'Tablero del día',
  dailyStatus: 'Tablero del día',
  cleared: '¡Agua por todas partes!',
  next: '▶ Siguiente tablero',
  again: '↻ Otra vez',
  map: '☰ Lotes',
  back: '‹ Volver',
};

export const STRINGS = { en, es };
