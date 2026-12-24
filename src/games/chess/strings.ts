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

// Chinese
const zh: typeof en = {
  vsCpu: '你执白，先走',
  versus: '白方对黑方',
  lastMove: (m) => `上一步 ${m}`,
  yourTurn: '轮到你走',
  thinking: '思考中…',
  sideTurn: (c) => (c === 0 ? '白方走棋' : '黑方走棋'),
  check: '将军！',
  promote: '升变为',
  youWin: '你赢了！',
  cpuWins: '电脑获胜',
  sideWins: (c) => (c === 0 ? '白方获胜' : '黑方获胜'),
  draw: '和棋',
  reasons: { mate: '将死', stalemate: '逼和', fifty: '五十步规则', repetition: '重复局面', material: '子力不足以将死' },
  legend: '点棋子查看走法',
  legend2p: '每步后把设备交给对方',
  share: (result, cpu) => `国际象棋${cpu ? '对战电脑' : ''}：${result}`,
};

export const STRINGS = { en, es, zh };
