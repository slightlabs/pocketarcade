import type { Player } from './logic';

const en = {
  vsCpu: 'You are X and go first',
  versus: 'X vs O',
  thinking: 'Thinking…',
  sentTo: 'Play in the glowing board',
  anywhere: 'Free move: play in any glowing board',
  sideSent: (p: Player): string => `${p === 1 ? 'X' : 'O'}: play in the glowing board`,
  sideAnywhere: (p: Player): string => `${p === 1 ? 'X' : 'O'}: free move, any glowing board`,
  youWin: 'You win!',
  cpuWins: 'The computer wins',
  sideWins: (p: Player): string => `${p === 1 ? 'X' : 'O'} wins!`,
  draw: 'A draw',
  legend: 'Your square sends the next player to that board.',
  legendCpu: 'Win three small boards in a row.',
  legend2p: 'Win three small boards in a row. Take turns.',
  share: (result: string, x: number, o: number) => `Ultimate Tic-Tac-Toe: ${result} (boards ${x}–${o})`,
};

const es: typeof en = {
  vsCpu: 'Eres X y empiezas',
  versus: 'X contra O',
  thinking: 'Pensando…',
  sentTo: 'Juega en el tablero iluminado',
  anywhere: 'Jugada libre: cualquier tablero iluminado',
  sideSent: (p) => `${p === 1 ? 'X' : 'O'}: juega en el tablero iluminado`,
  sideAnywhere: (p) => `${p === 1 ? 'X' : 'O'}: jugada libre`,
  youWin: '¡Ganas!',
  cpuWins: 'Gana el ordenador',
  sideWins: (p) => `¡Gana ${p === 1 ? 'X' : 'O'}!`,
  draw: 'Empate',
  legend: 'Tu casilla manda al rival a ese tablero.',
  legendCpu: 'Gana tres tableros pequeños en raya.',
  legend2p: 'Gana tres tableros pequeños en raya. Por turnos.',
  share: (result, x, o) => `Tres en raya definitivo: ${result} (tableros ${x}–${o})`,
};

export const STRINGS = { en, es };
