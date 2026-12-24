const en = {
  title: 'Nine Stones',
  names: ['First Capture', 'Seven by Seven', 'Take Three', 'Take Five', 'Tiny Garden', 'Two Ahead', 'Even Ground', 'White’s Bonus', 'The Big Board', 'Two Stones', 'Almost Even', 'Nine by Nine'],
  rules: ['This is Go, on small boards. You are Black. Take turns putting a stone on a crossing.', 'A stone or joined group with no empty point beside it is captured and removed.', 'In the first four levels, the first to capture enough stones wins.', 'After that it’s the full game: surround empty points. Every stone and every point you surround counts one.', 'You may not take a single stone straight back (the marked point).', 'When nothing is worth playing, pass. Two passes end the game. White gets a bonus for going second.'],
  you: 'Your move', foe: 'White is thinking…', take: (n: number) => `First to capture ${n} wins`, full: (k: number) => `Surround the most. White’s bonus: ${k}`, took: (a: number, b: number) => `Captured: you ${a}  ·  White ${b}`, pass: 'Pass', undo: 'Undo', passed: 'White passed', bad: 'You can’t play there', ko: 'You can’t take straight back yet', sure: 'Press Pass again to pass',
  score: (a: number, b: number) => `Black ${a} · White ${b}`, caught: (a: number, b: number) => `You captured ${a}, White ${b}.`,
};
const es: typeof en = {
  title: 'Nine Stones',
  names: ['Primera captura', 'Siete por siete', 'Captura tres', 'Captura cinco', 'Jardín pequeño', 'Dos de ventaja', 'Igualdad', 'Extra de Blanco', 'El tablero grande', 'Dos piedras', 'Casi iguales', 'Nueve por nueve'],
  rules: ['Esto es Go en tableros pequeños. Juegas con negras. Por turnos, poned una piedra en un cruce.', 'Una piedra o grupo unido sin ningún punto vacío al lado se captura y se retira.', 'En los cuatro primeros niveles gana quien capture antes las piedras pedidas.', 'Después se juega el Go completo: rodea puntos vacíos. Cada piedra y cada punto rodeado vale uno.', 'No puedes recapturar enseguida una piedra suelta (el punto marcado).', 'Si ya nada merece la pena, pasa. Dos pases acaban la partida. Blanco recibe un extra por ir segundo.'],
  you: 'Te toca', foe: 'Blanco piensa…', take: (n) => `Gana quien capture ${n}`, full: (k) => `Rodea más. Extra de Blanco: ${k}`, took: (a, b) => `Capturas: tú ${a}  ·  Blanco ${b}`, pass: 'Pasar', undo: 'Deshacer', passed: 'Blanco pasa', bad: 'Ahí no puedes jugar', ko: 'Aún no puedes recapturar', sure: 'Pulsa Pasar otra vez para pasar',
  score: (a, b) => `Negro ${a} · Blanco ${b}`, caught: (a, b) => `Capturaste ${a}; Blanco, ${b}.`,
};
// Chinese
const zh: typeof en = {
  title: '九路围棋',
  names: ['初次提子', '七路棋盘', '提三子', '提五子', '小小花园', '让先两子', '势均力敌', '白棋贴目', '大棋盘', '让两子', '几乎平等', '九路决战'],
  rules: ['这是小棋盘上的围棋。你执黑。双方轮流把棋子放在交叉点上。', '一颗棋子或相连的一块棋，旁边没有空点时就被提走。', '前四关中，先提够棋子的一方获胜。', '之后是完整对局：围住空点。棋盘上每颗子和每个围住的点都算一目。', '不能立刻把刚被提的单颗子提回来（标出的点）。', '没有值得下的地方时就停一手。双方都停手则对局结束。白棋后手，会得到贴目。'],
  you: '轮到你', foe: '白棋思考中…', take: (n) => `先提 ${n} 子者胜`, full: (k) => `围得多者胜。白棋贴目：${k}`, took: (a, b) => `提子：你 ${a}  ·  白棋 ${b}`, pass: '停一手', undo: '悔棋', passed: '白棋停了一手', bad: '不能下在那里', ko: '打劫：还不能立刻提回', sure: '再按一次“停一手”确认',
  score: (a, b) => `黑 ${a} · 白 ${b}`, caught: (a, b) => `你提了 ${a} 子，白棋提了 ${b} 子。`,
};

export const STRINGS = { en, es, zh };
