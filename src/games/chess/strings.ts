import type { Color } from './logic';

const en = {
  vsCpu: 'You play White and move first',
  versus: 'White vs Black',
  lastMove: (m: string) => `Last move ${m}`,
  yourTurn: 'Your move',
  thinking: 'Thinking…',
  sideTurn: (c: Color): string => (c === 0 ? 'White to move' : 'Black to move'),
  check: 'Check!',
  promote: 'Promote to',
  youWin: 'You win!',
  cpuWins: 'The computer wins',
  sideWins: (c: Color): string => (c === 0 ? 'White wins' : 'Black wins'),
  draw: 'Draw',
  reasons: { mate: 'checkmate', stalemate: 'stalemate', fifty: 'fifty-move rule', repetition: 'repetition', material: 'not enough pieces to mate' },
  legend: 'Tap a piece to see its moves',
  legend2p: 'Pass the device after each move',
  share: (result: string, cpu: boolean) => `Chess${cpu ? ' vs the computer' : ''}: ${result}`,
};

const es: typeof en = {
  vsCpu: 'Juegas con blancas y empiezas',
  versus: 'Blancas contra negras',
  lastMove: (m) => `Última jugada ${m}`,
  yourTurn: 'Te toca',
  thinking: 'Pensando…',
  sideTurn: (c) => (c === 0 ? 'Mueven blancas' : 'Mueven negras'),
  check: '¡Jaque!',
  promote: 'Coronar como',
  youWin: '¡Ganas!',
  cpuWins: 'Gana el ordenador',
  sideWins: (c) => (c === 0 ? 'Ganan blancas' : 'Ganan negras'),
  draw: 'Tablas',
  reasons: { mate: 'jaque mate', stalemate: 'ahogado', fifty: 'regla de los cincuenta movimientos', repetition: 'repetición', material: 'material insuficiente' },
  legend: 'Toca una pieza para ver sus jugadas',
  legend2p: 'Pasa el dispositivo tras cada jugada',
  share: (result, cpu) => `Ajedrez${cpu ? ' contra el ordenador' : ''}: ${result}`,
};

export const STRINGS = { en, es };
