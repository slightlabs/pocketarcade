import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty, par: number): string => `${{ easy: '4×4', normal: '5×5', hard: '6×6' }[l]} · par ${par}`,
  goal: 'Switch every light off',
  solved: 'Lights out!',
  moves: (n: number) => `${n} move${n === 1 ? '' : 's'}`,
  par: (n: number) => `Par ${n}`,
  hint: 'Hint',
  restart: 'Start over',
  share: (l: Difficulty, moves: number, par: number, hints: number) =>
    `Blackout ${{ easy: '4×4', normal: '5×5', hard: '6×6' }[l]}: ${moves} move${moves === 1 ? '' : 's'} (par ${par})${hints ? `, ${hints} hint${hints === 1 ? '' : 's'}` : ''}`,
};

const es: typeof en = {
  status: (l, par) => `${{ easy: '4×4', normal: '5×5', hard: '6×6' }[l]} · par ${par}`,
  goal: 'Apaga todas las luces',
  solved: '¡Todo apagado!',
  moves: (n) => `${n} movimiento${n === 1 ? '' : 's'}`,
  par: (n) => `Par ${n}`,
  hint: 'Pista',
  restart: 'Reiniciar',
  share: (l, moves, par, hints) =>
    `Apagón ${{ easy: '4×4', normal: '5×5', hard: '6×6' }[l]}: ${moves} movimiento${moves === 1 ? '' : 's'} (par ${par})${hints ? `, ${hints} pista${hints === 1 ? '' : 's'}` : ''}`,
};

export const STRINGS = { en, es };
