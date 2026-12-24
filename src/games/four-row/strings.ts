import type { Player } from './logic';

const en = {
  title: 'Four in a Row',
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
  title: 'Cuatro en Raya',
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

// Chinese
const zh: typeof en = {
  title: '四子棋',
  status: (wins, games) => `胜 ${wins} · 局数 ${games}`,
  versus: '金方 ● 对青方 ○',
  yourTurn: '你的回合',
  thinking: '电脑思考中…',
  playerTurn: (p) => (p === 1 ? '金方回合' : '青方回合'),
  playerWins: (p) => (p === 1 ? '金方获胜！' : '青方获胜！'),
  youWin: (pts) => `你赢了！+${pts}`,
  cpuWins: '电脑获胜',
  draw: '平局',
  drawPoints: (pts) => `平局 · +${pts}`,
  next: '点击或按空格开始下一局',
  legend: '你是金色（●），电脑是青色（○）',
  share: (score, wins) => `四子棋：连胜 ${wins} 局，${score} 分`,
};

export const STRINGS = { en, es, zh };
