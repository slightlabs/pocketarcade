const en = {
  names: ['First Fence', 'Garden Gap', 'Two Hedges', 'Level Ground', 'The Maze', 'Long Field', 'Four Gates', 'Short Supply', 'Hard Shoulder', 'The Knot', 'One Wall Down', 'Master Mason'],
  rules: ['Walk your blue pawn to the top row before the red one reaches the bottom.', 'Each turn, either step one square or build a wall two squares long.', 'Walls block both pawns. You can slow your rival down, but never shut them in completely.', 'If the pawns meet, you may jump over.', 'To build: choose a wall, tap a crossing to see it, then tap again to set it.', 'Stars count how far the rival still had to go.'],
  you: 'Your move', foe: 'Rival is thinking…', step: 'Step', flat: '▬ Wall', up: '▮ Wall', walls: (a: number, b: number) => `Your walls ${a}  ·  Rival’s ${b}`, way: (a: number, b: number) => `You need ${a} steps  ·  Rival ${b}`,
  bad: 'A wall can’t go there', none: 'No walls left', far: 'You can’t reach that square', note: (n: number) => `The rival still needed ${n}.`, lost: 'The rival got home first.',
};
const es: typeof en = {
  names: ['Primera valla', 'El hueco', 'Dos setos', 'Terreno llano', 'El laberinto', 'Campo largo', 'Cuatro puertas', 'Pocas piedras', 'Arcén duro', 'El nudo', 'Un muro menos', 'Maestro cantero'],
  rules: ['Lleva tu peón azul a la fila de arriba antes de que el rojo llegue abajo.', 'En cada turno, da un paso o construye un muro de dos casillas de largo.', 'Los muros frenan a los dos. Puedes retrasar al rival, pero nunca encerrarlo del todo.', 'Si los peones se encuentran, puedes saltar por encima.', 'Para construir: elige un muro, toca un cruce para verlo y toca otra vez para fijarlo.', 'Las estrellas cuentan cuánto le faltaba al rival.'],
  you: 'Te toca', foe: 'El rival piensa…', step: 'Andar', flat: '▬ Muro', up: '▮ Muro', walls: (a, b) => `Tus muros ${a}  ·  Rival ${b}`, way: (a, b) => `Te faltan ${a} pasos  ·  Rival ${b}`,
  bad: 'Ahí no cabe un muro', none: 'No te quedan muros', far: 'No llegas a esa casilla', note: (n) => `Al rival aún le faltaban ${n}.`, lost: 'El rival llegó primero.',
};
export const STRINGS = { en, es };
