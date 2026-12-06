import type { Player } from './logic';

const en = {
  status: (wins: number, games: number) => `Wins ${wins} · games ${games}`,
  versus: 'Gold ● vs Teal ○',
  yourTurn: 'Your turn',
  thinking: 'Computer is thinking…',
  playerTurn: (p: Player): string => (p === 1 ? 'Gold’s turn' : 'Teal’s turn'),
  playerWins: (p: Player): string => (p === 1 ? 'Gold wins!' : 'Teal wins!'),
  youWin: (pts: number) => `You win! +${pts}`,
  cpuWins: 'The computer wins',
  draw: 'A draw',
  drawPoints: (pts: number) => `A draw · +${pts}`,
  next: 'Tap or press Space for the next game',
  legend: 'You are gold (●), the computer is teal (○)',
  share: (score: number, wins: number) => `Four in a Row: ${wins} wins in a row, ${score} points`,
};

const es: typeof en = {
  status: (wins, games) => `Victorias ${wins} · partidas ${games}`,
  versus: 'Oro ● contra Turquesa ○',
  yourTurn: 'Te toca',
  thinking: 'El ordenador piensa…',
  playerTurn: (p) => (p === 1 ? 'Turno de Oro' : 'Turno de Turquesa'),
  playerWins: (p) => (p === 1 ? '¡Gana Oro!' : '¡Gana Turquesa!'),
  youWin: (pts) => `¡Ganas! +${pts}`,
  cpuWins: 'Gana el ordenador',
  draw: 'Empate',
  drawPoints: (pts) => `Empate · +${pts}`,
  next: 'Toca o pulsa Espacio para la siguiente',
  legend: 'Tú eres oro (●), el ordenador turquesa (○)',
  share: (score, wins) => `Four in a Row: ${wins} victorias seguidas, ${score} puntos`,
};

export const STRINGS = { en, es };
