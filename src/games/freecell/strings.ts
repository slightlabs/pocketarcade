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

// Chinese
const zh: typeof en = {
  status: (cells, moves) => `${cells} 个空当 · ${moves} 步`,
  undo: '撤销',
  win: '你赢了！',
  noMoves: '无路可走了',
  stuckHelp: '撤销再试，或点这里结束',
  share: (cells, home, moves, won) => `空当接龙（${cells} 个空当）：${won ? `${moves} 步解开` : `52 张中归位 ${home} 张`}`,
};

export const STRINGS = { en, es, zh };
