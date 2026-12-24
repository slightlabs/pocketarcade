const en = {
  title: 'Sunhollow',
  names: ['Clearing', 'Morning Side', 'Old Stone', 'Rich Soil', 'Twin Stones', 'Deep Shade', 'Four Posts', 'Tall Rivals', 'The Monolith', 'Long Summer', 'Stone Ring', 'Sun and Shadow'],
  rules: ['You and the rival share a clearing. Your trees are round, theirs are pointed.', 'Each turn the sun moves a step round. Every tree in sunlight gives light: 1, 2 or 3 by its size.', 'A tree throws a shadow as long as it is tall. Trees the same size or smaller in that shadow get nothing.', 'Spend light: plant a seed near a tree (1), grow it (1, 2, then 3), and fell a full-grown tree for points (4).', 'Soil is richer towards the middle: felling scores 8, 11, 14 or 18.', 'Each space acts once a turn. Most points when the last day ends wins.'],
  you: 'Your turn', foe: 'Rival’s turn…', turn: (a: number, b: number) => `Turn ${a} of ${b}`, score: 'Points', light: 'Light', next: 'Shadows next turn',
  seed: (n: number) => `Plant seed · ${n}`, grow: (n: number) => `Grow · ${n}`, fell: (n: number, p: number) => `Fell for ${p} · ${n}`, end: 'End turn', pick: 'Tap a tree or an empty space', used: 'That tree has acted this turn', poor: 'Not enough light', none: 'Too far from your trees', theirs: 'That’s the rival’s tree', stone: 'A standing stone: it only casts shade',
  note: (a: number, b: number) => `You ${a} · Rival ${b}`,
};
const es: typeof en = {
  title: 'Sunhollow',
  names: ['El claro', 'Lado del alba', 'Piedra vieja', 'Tierra rica', 'Piedras gemelas', 'Sombra honda', 'Cuatro postes', 'Rivales altos', 'El monolito', 'Largo verano', 'Anillo de piedra', 'Sol y sombra'],
  rules: ['Tú y el rival compartís un claro. Tus árboles son redondos; los suyos, puntiagudos.', 'En cada turno el sol avanza un paso. Cada árbol al sol da luz: 1, 2 o 3 según su tamaño.', 'Un árbol da sombra tan larga como su altura. Los de igual o menor tamaño que queden en ella no reciben nada.', 'Gasta luz: planta una semilla cerca de un árbol (1), hazla crecer (1, 2 y 3) y tala un árbol grande para ganar puntos (4).', 'La tierra es mejor hacia el centro: talar da 8, 11, 14 o 18.', 'Cada casilla actúa una vez por turno. Gana quien tenga más puntos al final.'],
  you: 'Te toca', foe: 'Turno del rival…', turn: (a, b) => `Turno ${a} de ${b}`, score: 'Puntos', light: 'Luz', next: 'Sombras del próximo turno',
  seed: (n) => `Plantar · ${n}`, grow: (n) => `Crecer · ${n}`, fell: (n, p) => `Talar por ${p} · ${n}`, end: 'Fin del turno', pick: 'Toca un árbol o un hueco', used: 'Ese árbol ya actuó este turno', poor: 'No tienes luz suficiente', none: 'Demasiado lejos de tus árboles', theirs: 'Ese árbol es del rival', stone: 'Una piedra: solo da sombra',
  note: (a, b) => `Tú ${a} · Rival ${b}`,
};
// Chinese
const zh: typeof en = {
  title: '向阳谷',
  names: ['林间空地', '向晨坡', '古老石头', '肥沃土壤', '双石', '深深树荫', '四根石柱', '高大对手', '巨石碑', '漫长夏日', '石环', '日与影'],
  rules: ['你和对手共用一片空地。你的树是圆的，对手的是尖的。', '每回合太阳绕行一步。阳光下的树按大小产出 1、2 或 3 点阳光。', '树有多高，影子就有多长。影子里同样大小或更小的树得不到阳光。', '花费阳光：在树旁播种（1），让它长大（1、2、再 3），砍下长成的大树得分（4）。', '越靠中间土壤越肥：砍树得 8、11、14 或 18 分。', '每个位置每回合只能行动一次。最后一天结束时分数最高者获胜。'],
  you: '你的回合', foe: '对手的回合…', turn: (a, b) => `第 ${a}/${b} 回合`, score: '分数', light: '阳光', next: '下回合阴影',
  seed: (n) => `播种 · ${n}`, grow: (n) => `长大 · ${n}`, fell: (n, p) => `砍树得 ${p} · ${n}`, end: '结束回合', pick: '点一棵树或空位', used: '这棵树本回合已行动', poor: '阳光不足', none: '离你的树太远', theirs: '那是对手的树', stone: '立石：只会投下阴影',
  note: (a, b) => `你 ${a} · 对手 ${b}`,
};

export const STRINGS = { en, es, zh };
