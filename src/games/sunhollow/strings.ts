const en = {
  names: ['Clearing', 'Morning Side', 'Old Stone', 'Rich Soil', 'Twin Stones', 'Deep Shade', 'Four Posts', 'Tall Rivals', 'The Monolith', 'Long Summer', 'Stone Ring', 'Sun and Shadow'],
  rules: ['You and the rival share a clearing. Your trees are round, theirs are pointed.', 'Each turn the sun moves a step round. Every tree in sunlight gives light: 1, 2 or 3 by its size.', 'A tree throws a shadow as long as it is tall. Trees the same size or smaller in that shadow get nothing.', 'Spend light: plant a seed near a tree (1), grow it (1, 2, then 3), and fell a full-grown tree for points (4).', 'Soil is richer towards the middle: felling scores 8, 11, 14 or 18.', 'Each space acts once a turn. Most points when the last day ends wins.'],
  you: 'Your turn', foe: 'Rival’s turn…', turn: (a: number, b: number) => `Turn ${a} of ${b}`, score: 'Points', light: 'Light', next: 'Shadows next turn',
  seed: (n: number) => `Plant seed · ${n}`, grow: (n: number) => `Grow · ${n}`, fell: (n: number, p: number) => `Fell for ${p} · ${n}`, end: 'End turn', pick: 'Tap a tree or an empty space', used: 'That tree has acted this turn', poor: 'Not enough light', none: 'Too far from your trees', theirs: 'That’s the rival’s tree', stone: 'A standing stone: it only casts shade',
  note: (a: number, b: number) => `You ${a} · Rival ${b}`,
};
const es: typeof en = {
  names: ['El claro', 'Lado del alba', 'Piedra vieja', 'Tierra rica', 'Piedras gemelas', 'Sombra honda', 'Cuatro postes', 'Rivales altos', 'El monolito', 'Largo verano', 'Anillo de piedra', 'Sol y sombra'],
  rules: ['Tú y el rival compartís un claro. Tus árboles son redondos; los suyos, puntiagudos.', 'En cada turno el sol avanza un paso. Cada árbol al sol da luz: 1, 2 o 3 según su tamaño.', 'Un árbol da sombra tan larga como su altura. Los de igual o menor tamaño que queden en ella no reciben nada.', 'Gasta luz: planta una semilla cerca de un árbol (1), hazla crecer (1, 2 y 3) y tala un árbol grande para ganar puntos (4).', 'La tierra es mejor hacia el centro: talar da 8, 11, 14 o 18.', 'Cada casilla actúa una vez por turno. Gana quien tenga más puntos al final.'],
  you: 'Te toca', foe: 'Turno del rival…', turn: (a, b) => `Turno ${a} de ${b}`, score: 'Puntos', light: 'Luz', next: 'Sombras del próximo turno',
  seed: (n) => `Plantar · ${n}`, grow: (n) => `Crecer · ${n}`, fell: (n, p) => `Talar por ${p} · ${n}`, end: 'Fin del turno', pick: 'Toca un árbol o un hueco', used: 'Ese árbol ya actuó este turno', poor: 'No tienes luz suficiente', none: 'Demasiado lejos de tus árboles', theirs: 'Ese árbol es del rival', stone: 'Una piedra: solo da sombra',
  note: (a, b) => `Tú ${a} · Rival ${b}`,
};
export const STRINGS = { en, es };
