const en = {
  title: 'Convoy',
  names: ['Morning Crossing', 'Three Merchants', 'Tug of War', 'Full Escort', 'Long Guns', 'Broken Reef', 'The Brute', 'Close Quarters', 'Crossfire', 'Storm Coast', 'Five Lanterns', 'The Last Harbour'],
  rules: ['Bring enough merchants off the top of the chart. They sail one square up each turn.', 'Red arrows show where each raider will strike when you end the turn. They strike there whatever has changed, so move them, sink them or get in the way.', 'Tap an escort, then a lit square to sail. After that, tap a ship marked with a ring to act. Each escort sails once, then acts once.', 'Gunboat: hits the first ship in a straight line for 1 and pushes it. Cruiser: hits next door for 2. Tug: pushes next door, without harm, merchants too.', 'A ship pushed into a rock or another ship takes 1 damage, and so does what it hits. Raiders can be made to strike each other!', 'Bubbles show where raiders will surface. Sit there to keep one down, at the cost of 1 hull.'],
  head: (a: number, b: number) => `Safe ${a} · need ${b}`, turn: (n: number) => `Turn ${n}`, sunk: (n: number, m: number) => `Lost ${n} · may lose ${m}`, undo: 'Undo turn', end: 'End turn',
  ship: { cargo: 'Merchant: bring it to the top', gun: 'Gunboat: 1 damage and a push, any distance', tug: 'Tug: pushes the ship next door', cruiser: 'Cruiser: 2 damage next door', raider: 'Raider: strikes next door for 1', sniper: 'Sniper: strikes in a line for 1', brute: 'Brute: strikes next door for 2' }, pick: 'Tap one of your escorts', spent: 'It has finished its turn', none: 'Out of reach',
  won: (n: number) => `${n} merchants made it through.`, lost: 'Too many merchants were lost.',
};
const es: typeof en = {
  title: 'Convoy',
  names: ['Travesía matinal', 'Tres mercantes', 'Tira y afloja', 'Escolta completa', 'Cañones largos', 'Arrecife roto', 'El bruto', 'Cuerpo a cuerpo', 'Fuego cruzado', 'Costa de tormentas', 'Cinco faroles', 'El último puerto'],
  rules: ['Saca suficientes mercantes por arriba del mapa. Avanzan una casilla por turno.', 'Las flechas rojas muestran dónde atacará cada corsario al acabar el turno. Atacan ahí pase lo que pase: muévelos, húndelos o ponte en medio.', 'Toca una escolta y luego una casilla iluminada para navegar. Después toca un barco con anillo para actuar. Cada escolta navega una vez y luego actúa una vez.', 'Cañonera: da al primer barco en línea recta, 1 de daño y lo empuja. Crucero: 2 de daño al lado. Remolcador: empuja al de al lado sin dañarlo, también a mercantes.', 'Un barco empujado contra una roca u otro barco sufre 1 de daño, y también lo que golpea. ¡Haz que los corsarios se ataquen entre sí!', 'Las burbujas muestran dónde saldrán corsarios. Ponte encima para impedirlo, a cambio de 1 de casco.'],
  head: (a, b) => `A salvo ${a} · faltan ${Math.max(0, b - a)}`, turn: (n) => `Turno ${n}`, sunk: (n, m) => `Perdidos ${n} · máximo ${m}`, undo: 'Deshacer', end: 'Fin del turno',
  ship: { cargo: 'Mercante: llévalo arriba', gun: 'Cañonera: 1 de daño y empuje, a distancia', tug: 'Remolcador: empuja al barco de al lado', cruiser: 'Crucero: 2 de daño al lado', raider: 'Corsario: ataca al lado, 1 de daño', sniper: 'Tirador: ataca en línea, 1 de daño', brute: 'Bruto: ataca al lado, 2 de daño' }, pick: 'Toca una de tus escoltas', spent: 'Ya terminó su turno', none: 'Fuera de alcance',
  won: (n) => `Llegaron ${n} mercantes.`, lost: 'Se perdieron demasiados mercantes.',
};
// Chinese
const zh: typeof en = {
  title: '护航船队',
  names: ['清晨渡海', '三位商人', '拖船拉锯', '全员护航', '远程火炮', '破碎礁石', '蛮横巨舰', '近身缠斗', '交叉火力', '风暴海岸', '五盏灯笼', '最后的港湾'],
  rules: ['把足够多的商船送出海图顶部。它们每回合向上航行一格。', '红色箭头表示结束回合时每个海盗将攻击的位置。无论局面怎么变，它们都会打那里，所以要推开、击沉或挡住它们。', '点护卫舰，再点亮起的格子航行。然后点带圈的船行动。每艘护卫舰航行一次、行动一次。', '炮艇：击中直线上的第一艘船，造成 1 点伤害并推开。巡洋舰：对相邻目标造成 2 点伤害。拖船：推开相邻的船，不造成伤害，商船也行。', '被推到礁石或其他船上的船受到 1 点伤害，被撞的一方也是。可以让海盗互相攻击！', '气泡表示海盗将浮出的位置。停在那里可以压住它，代价是 1 点船体。'],
  head: (a, b) => `已安全 ${a} · 需要 ${b}`, turn: (n) => `第 ${n} 回合`, sunk: (n, m) => `损失 ${n} · 最多 ${m}`, undo: '撤销回合', end: '结束回合',
  ship: { cargo: '商船：把它送到顶部', gun: '炮艇：1 点伤害并推开，距离不限', tug: '拖船：推开相邻的船', cruiser: '巡洋舰：对相邻目标 2 点伤害', raider: '海盗：攻击相邻格，1 点', sniper: '狙击舰：直线攻击，1 点', brute: '巨舰：攻击相邻格，2 点' }, pick: '点你的一艘护卫舰', spent: '它本回合已行动完', none: '够不着',
  won: (n) => `${n} 艘商船成功通过。`, lost: '损失的商船太多了。',
};

export const STRINGS = { en, es, zh };
