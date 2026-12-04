const en = {
  status: (moves: number, draw3: boolean) => `Moves ${moves}${draw3 ? ' · Draw 3' : ''}`,
  win: 'You win!',
  noMoves: 'No moves left',
  undo: '↶ Undo',
};

const es: typeof en = {
  status: (moves, draw3) => `Movimientos ${moves}${draw3 ? ' · Robar 3' : ''}`,
  win: '¡Has ganado!',
  noMoves: 'No quedan movimientos',
  undo: '↶ Deshacer',
};

export const STRINGS = { en, es };
