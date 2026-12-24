import type { Side } from './logic';

const en = {
  title: 'Checkers',
  vsCpu: 'You play Red and move first',
  versus: 'Red vs White',
  yourTurn: 'Your turn',
  thinking: 'Thinking…',
  sideTurn: (s: Side): string => (s === 1 ? 'Red to move' : 'White to move'),
  mustJump: 'You must jump',
  cantMove: 'That piece can’t move',
  youWin: 'You win!',
  cpuWins: 'The computer wins',
  sideWins: (s: Side): string => (s === 1 ? 'Red wins!' : 'White wins!'),
  draw: 'A draw',
  legend: 'Ringed pieces can move. Jumps are compulsory.',
  legend2p: 'Pass the device after each move',
  share: (score: number, won: boolean) => (won ? `Checkers: beat the computer for ${score} points` : 'Checkers: the computer won this time'),
};

const es: typeof en = {
  title: 'Damas',
  vsCpu: 'Juegas con rojas y empiezas',
  versus: 'Rojas contra blancas',
  yourTurn: 'Te toca',
  thinking: 'Pensando…',
  sideTurn: (s) => (s === 1 ? 'Mueven rojas' : 'Mueven blancas'),
  mustJump: 'Tienes que comer',
  cantMove: 'Esa pieza no puede mover',
  youWin: '¡Ganas!',
  cpuWins: 'Gana el ordenador',
  sideWins: (s) => (s === 1 ? '¡Ganan rojas!' : '¡Ganan blancas!'),
  draw: 'Tablas',
  legend: 'Las piezas con anillo pueden mover. Comer es obligatorio.',
  legend2p: 'Pasa el dispositivo tras cada jugada',
  share: (score, won) => (won ? `Damas: le gané al ordenador, ${score} puntos` : 'Damas: esta vez ganó el ordenador'),
};

// Chinese
const zh: typeof en = {
  title: '西洋跳棋',
  vsCpu: '你执红，先走',
  versus: '红方对白方',
  yourTurn: '你的回合',
  thinking: '思考中…',
  sideTurn: (s) => (s === 1 ? '红方走棋' : '白方走棋'),
  mustJump: '必须跳吃',
  cantMove: '这枚棋子不能走',
  youWin: '你赢了！',
  cpuWins: '电脑获胜',
  sideWins: (s) => (s === 1 ? '红方获胜！' : '白方获胜！'),
  draw: '平局',
  legend: '带圈的棋子可以走。能吃必须吃。',
  legend2p: '每步后把设备交给对方',
  share: (score, won) => (won ? `西洋跳棋：战胜电脑，得 ${score} 分` : '西洋跳棋：这次电脑赢了'),
};

export const STRINGS = { en, es, zh };
