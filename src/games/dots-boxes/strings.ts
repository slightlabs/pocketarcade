import type { Player } from './logic';

const en = {
  vsCpu: 'You are red and go first',
  versus: 'Red vs Teal',
  you: 'You',
  cpu: 'Computer',
  side: (p: Player): string => (p === 1 ? 'Red' : 'Teal'),
  youMark: 'Y',
  cpuMark: 'C',
  mark: (p: Player): string => (p === 1 ? '1' : '2'),
  thinking: 'Thinking…',
  yourTurn: 'Your turn: draw a line',
  sideTurn: (p: Player): string => `${p === 1 ? 'Red' : 'Teal'}: draw a line`,
  again: 'Box! Go again',
  youWin: 'You win!',
  cpuWins: 'The computer wins',
  sideWins: (p: Player): string => `${p === 1 ? 'Red' : 'Teal'} wins!`,
  draw: 'A draw',
  legend: 'Close a box to claim it and move again.',
  legendCpu: 'Try not to draw a box’s third side.',
  legend2p: 'Take turns drawing lines.',
  share: (result: string, a: number, b: number) => `Dots & Boxes: ${result} (${a}–${b})`,
};

const es: typeof en = {
  vsCpu: 'Eres rojo y empiezas',
  versus: 'Rojo contra turquesa',
  you: 'Tú',
  cpu: 'Ordenador',
  side: (p) => (p === 1 ? 'Rojo' : 'Turquesa'),
  youMark: 'T',
  cpuMark: 'O',
  mark: (p) => (p === 1 ? '1' : '2'),
  thinking: 'Pensando…',
  yourTurn: 'Te toca: traza una línea',
  sideTurn: (p) => `${p === 1 ? 'Rojo' : 'Turquesa'}: traza una línea`,
  again: '¡Cuadro! Juega otra vez',
  youWin: '¡Ganas!',
  cpuWins: 'Gana el ordenador',
  sideWins: (p) => `¡Gana ${p === 1 ? 'rojo' : 'turquesa'}!`,
  draw: 'Empate',
  legend: 'Cierra un cuadro para ganarlo y vuelve a jugar.',
  legendCpu: 'Evita trazar el tercer lado de un cuadro.',
  legend2p: 'Trazad líneas por turnos.',
  share: (result, a, b) => `Puntos y cajas: ${result} (${a}–${b})`,
};

export const STRINGS = { en, es };
