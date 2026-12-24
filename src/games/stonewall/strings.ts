const en = {
  title: 'Stonewall',
  names: ['First Fence', 'Garden Gap', 'Two Hedges', 'Level Ground', 'The Maze', 'Long Field', 'Four Gates', 'Short Supply', 'Hard Shoulder', 'The Knot', 'One Wall Down', 'Master Mason'],
  rules: ['Walk your blue pawn to the top row before the red one reaches the bottom.', 'Each turn, either step one square or build a wall two squares long.', 'Walls block both pawns. You can slow your rival down, but never shut them in completely.', 'If the pawns meet, you may jump over.', 'To build: choose a wall, tap a crossing to see it, then tap again to set it.', 'Stars count how far the rival still had to go.'],
  you: 'Your move', foe: 'Rival is thinking…', step: 'Step', flat: '▬ Wall', up: '▮ Wall', walls: (a: number, b: number) => `Your walls ${a}  ·  Rival’s ${b}`, way: (a: number, b: number) => `You need ${a} steps  ·  Rival ${b}`,
  bad: 'A wall can’t go there', none: 'No walls left', far: 'You can’t reach that square', note: (n: number) => `The rival still needed ${n}.`, lost: 'The rival got home first.',
};
const es: typeof en = {
  title: 'Stonewall',
  names: ['Primera valla', 'El hueco', 'Dos setos', 'Terreno llano', 'El laberinto', 'Campo largo', 'Cuatro puertas', 'Pocas piedras', 'Arcén duro', 'El nudo', 'Un muro menos', 'Maestro cantero'],
  rules: ['Lleva tu peón azul a la fila de arriba antes de que el rojo llegue abajo.', 'En cada turno, da un paso o construye un muro de dos casillas de largo.', 'Los muros frenan a los dos. Puedes retrasar al rival, pero nunca encerrarlo del todo.', 'Si los peones se encuentran, puedes saltar por encima.', 'Para construir: elige un muro, toca un cruce para verlo y toca otra vez para fijarlo.', 'Las estrellas cuentan cuánto le faltaba al rival.'],
  you: 'Te toca', foe: 'El rival piensa…', step: 'Andar', flat: '▬ Muro', up: '▮ Muro', walls: (a, b) => `Tus muros ${a}  ·  Rival ${b}`, way: (a, b) => `Te faltan ${a} pasos  ·  Rival ${b}`,
  bad: 'Ahí no cabe un muro', none: 'No te quedan muros', far: 'No llegas a esa casilla', note: (n) => `Al rival aún le faltaban ${n}.`, lost: 'El rival llegó primero.',
};
// Chinese
const zh: typeof en = {
  title: '石墙棋',
  names: ['第一道栅栏', '花园缺口', '两道树篱', '平坦之地', '迷宫', '长长的田野', '四扇门', '物资短缺', '艰难路肩', '绳结', '少一面墙', '石匠大师'],
  rules: ['在红棋走到底行之前，把你的蓝棋走到顶行。', '每回合走一格，或造一面两格长的墙。', '墙会挡住双方。你可以拖慢对手，但不能把对方完全封死。', '两枚棋子相遇时可以跳过去。', '造墙：选一种墙，点交叉点预览，再点一次放下。', '星数看对手还差多远。'],
  you: '你的回合', foe: '对手思考中…', step: '走一步', flat: '▬ 墙', up: '▮ 墙', walls: (a, b) => `你的墙 ${a}  ·  对手 ${b}`, way: (a, b) => `你还需 ${a} 步  ·  对手 ${b} 步`,
  bad: '墙不能放在那里', none: '没有墙了', far: '走不到那一格', note: (n) => `对手还差 ${n} 步。`, lost: '对手先到了。',
};

export const STRINGS = { en, es, zh };
