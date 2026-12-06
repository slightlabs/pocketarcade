const en = {
  status: (cells: number, moves: number): string => `${cells} free cell${cells === 1 ? '' : 's'} · ${moves} move${moves === 1 ? '' : 's'}`,
  undo: 'Undo',
  win: 'You win!',
  noMoves: 'No moves left',
  stuckHelp: 'Undo to try again, or tap here to finish',
  share: (cells: number, home: number, moves: number, won: boolean) => `FreeCell (${cells} cells): ${won ? `solved in ${moves} moves` : `${home} of 52 cards home`}`,
};

const es: typeof en = {
  status: (cells, moves) => `${cells} celda${cells === 1 ? '' : 's'} libre${cells === 1 ? '' : 's'} · ${moves} movimiento${moves === 1 ? '' : 's'}`,
  undo: 'Deshacer',
  win: '¡Ganaste!',
  noMoves: 'Sin movimientos',
  stuckHelp: 'Deshaz para reintentar, o toca aquí para terminar',
  share: (cells, home, moves, won) => `Carta blanca (${cells} celdas): ${won ? `resuelto en ${moves} movimientos` : `${home} de 52 cartas en casa`}`,
};

export const STRINGS = { en, es };
