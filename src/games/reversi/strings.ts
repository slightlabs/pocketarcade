import type { Side } from './logic';

const en = {
  vsCpu: 'You play Dark and move first',
  versus: 'Dark ● vs Light ○',
  yourTurn: 'Your turn',
  thinking: 'Thinking…',
  sideTurn: (s: Side): string => (s === 1 ? 'Dark to move' : 'Light to move'),
  passes: (s: Side): string => (s === 1 ? 'Dark can’t move: pass' : 'Light can’t move: pass'),
  youWin: 'You win!',
  cpuWins: 'The computer wins',
  sideWins: (s: Side): string => (s === 1 ? 'Dark wins!' : 'Light wins!'),
  draw: 'A draw',
  legend: 'Dashed rings show where you can play',
  legend2p: 'Pass the device after each move',
  share: (dark: number, light: number, cpu: boolean) => `Reversi: ${dark}–${light}${cpu ? ' against the computer' : ''}`,
};

const es: typeof en = {
  vsCpu: 'Juegas con negras y empiezas',
  versus: 'Negras ● contra blancas ○',
  yourTurn: 'Te toca',
  thinking: 'Pensando…',
  sideTurn: (s) => (s === 1 ? 'Mueven negras' : 'Mueven blancas'),
  passes: (s) => (s === 1 ? 'Negras no pueden mover: pasan' : 'Blancas no pueden mover: pasan'),
  youWin: '¡Ganas!',
  cpuWins: 'Gana el ordenador',
  sideWins: (s) => (s === 1 ? '¡Ganan negras!' : '¡Ganan blancas!'),
  draw: 'Empate',
  legend: 'Los anillos punteados marcan dónde puedes jugar',
  legend2p: 'Pasa el dispositivo tras cada jugada',
  share: (dark, light, cpu) => `Reversi: ${dark}–${light}${cpu ? ' contra el ordenador' : ''}`,
};

// Chinese
const zh: typeof en = {
  vsCpu: '你执黑，先走',
  versus: '黑方 ● 对白方 ○',
  yourTurn: '你的回合',
  thinking: '思考中…',
  sideTurn: (s) => (s === 1 ? '黑方落子' : '白方落子'),
  passes: (s) => (s === 1 ? '黑方无处可下：跳过' : '白方无处可下：跳过'),
  youWin: '你赢了！',
  cpuWins: '电脑获胜',
  sideWins: (s) => (s === 1 ? '黑方获胜！' : '白方获胜！'),
  draw: '平局',
  legend: '虚线圈表示可以落子的位置',
  legend2p: '每步后把设备交给对方',
  share: (dark, light, cpu) => `黑白棋：${dark}–${light}${cpu ? '，对战电脑' : ''}`,
};

export const STRINGS = { en, es, zh };
