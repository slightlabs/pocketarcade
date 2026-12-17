const en = {
  names: ['First Capture', 'Seven by Seven', 'Take Three', 'Take Five', 'Tiny Garden', 'Two Ahead', 'Even Ground', 'White’s Bonus', 'The Big Board', 'Two Stones', 'Almost Even', 'Nine by Nine'],
  rules: ['This is Go, on small boards. You are Black. Take turns putting a stone on a crossing.', 'A stone or joined group with no empty point beside it is captured and removed.', 'In the first four levels, the first to capture enough stones wins.', 'After that it’s the full game: surround empty points. Every stone and every point you surround counts one.', 'You may not take a single stone straight back (the marked point).', 'When nothing is worth playing, pass. Two passes end the game. White gets a bonus for going second.'],
  you: 'Your move', foe: 'White is thinking…', take: (n: number) => `First to capture ${n} wins`, full: (k: number) => `Surround the most. White’s bonus: ${k}`, took: (a: number, b: number) => `Captured: you ${a}  ·  White ${b}`, pass: 'Pass', undo: 'Undo', passed: 'White passed', bad: 'You can’t play there', ko: 'You can’t take straight back yet', sure: 'Press Pass again to pass',
  score: (a: number, b: number) => `Black ${a} · White ${b}`, caught: (a: number, b: number) => `You captured ${a}, White ${b}.`,
};
const es: typeof en = {
  names: ['Primera captura', 'Siete por siete', 'Captura tres', 'Captura cinco', 'Jardín pequeño', 'Dos de ventaja', 'Igualdad', 'Extra de Blanco', 'El tablero grande', 'Dos piedras', 'Casi iguales', 'Nueve por nueve'],
  rules: ['Esto es Go en tableros pequeños. Juegas con negras. Por turnos, poned una piedra en un cruce.', 'Una piedra o grupo unido sin ningún punto vacío al lado se captura y se retira.', 'En los cuatro primeros niveles gana quien capture antes las piedras pedidas.', 'Después se juega el Go completo: rodea puntos vacíos. Cada piedra y cada punto rodeado vale uno.', 'No puedes recapturar enseguida una piedra suelta (el punto marcado).', 'Si ya nada merece la pena, pasa. Dos pases acaban la partida. Blanco recibe un extra por ir segundo.'],
  you: 'Te toca', foe: 'Blanco piensa…', take: (n) => `Gana quien capture ${n}`, full: (k) => `Rodea más. Extra de Blanco: ${k}`, took: (a, b) => `Capturas: tú ${a}  ·  Blanco ${b}`, pass: 'Pasar', undo: 'Deshacer', passed: 'Blanco pasa', bad: 'Ahí no puedes jugar', ko: 'Aún no puedes recapturar', sure: 'Pulsa Pasar otra vez para pasar',
  score: (a, b) => `Negro ${a} · Blanco ${b}`, caught: (a, b) => `Capturaste ${a}; Blanco, ${b}.`,
};
export const STRINGS = { en, es };
