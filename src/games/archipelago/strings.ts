const en = {
  title: 'Archipelago',
  names: ['Uncharted', 'A Rival Sail', 'Green Isles', 'Narrow Waters', 'Three Flags', 'Coral Throne', 'Spice Wind', 'Old Enemies', 'Wide Horizon', 'Four Captains', 'Iron Tide', 'Lord of the Isles'],
  rules: ['Hold enough islands to win before the turns run out. Rivals are racing for the same thing.', 'Tap one of your islands, then another in range to sail there. Ships can sail once a turn. New ships wait until the next one.', 'Attackers must outnumber defenders, and lose about as many ships as they meet. A fort makes defenders count for more.', 'Every island pays 1 gold a turn. Ports pay 2 more, and 3 on gold islands. Yards launch up to 3 ships a turn. Islands have room for 1 to 4 buildings.', 'Schools earn science for three discoveries: Sails reach further, Guns hit harder, Trade makes ports pay more.', 'Captains keep the peace for the first 6 turns. Use that time to settle the empty islands.'],
  head: (a: number, b: number) => `Turn ${a} of ${b}`, gold: (n: number, i: number) => `💰 ${n} (+${i})`, study: (n: number, i: number) => `Science ${n} (+${i})`, isles: (n: number, m: number) => `Islands ${n} / ${m}`,
  build: { port: 'Port', yard: 'Yard', fort: 'Fort', school: 'School', ship: 'Ship' }, tech: { sails: 'Sails', guns: 'Guns', trade: 'Trade' }, sail: (n: number) => `Sail ${n}`, all: 'All', end: 'End turn',
  pick: 'Tap one of your islands', own: (r: number, n: number, s: number, m: number) => `${r} of ${n} ships ready · buildings ${s} / ${m}`, wins: 'Your ships should win', loses: 'Too few ships to win', move: 'Join your own ships', far: 'Too far to sail', peace: (n: number) => `Peace until turn ${n}`, fog: 'Unexplored: sail closer', none: 'No ships ready here', poor: 'Not enough gold', room: 'No room left there', yard: 'Needs a yard, 3 ships a turn at most', science: 'Not enough science', took: 'Island taken!', lost: 'The landing failed', hit: 'A rival took one of your islands!',
  won: (n: number) => `You rule the sea by turn ${n}.`, late: 'The turns ran out.', beaten: 'A rival rules the sea.',
};
const es: typeof en = {
  title: 'Archipelago',
  names: ['Sin mapa', 'Una vela rival', 'Islas verdes', 'Aguas estrechas', 'Tres banderas', 'Trono de coral', 'Viento de especias', 'Viejos enemigos', 'Horizonte ancho', 'Cuatro capitanes', 'Marea de hierro', 'Señor de las islas'],
  rules: ['Domina suficientes islas antes de que se acaben los turnos. Los rivales buscan lo mismo.', 'Toca una isla tuya y luego otra a tu alcance para navegar. Cada barco navega una vez por turno; los nuevos esperan al siguiente.', 'El atacante debe superar al defensor y pierde más o menos tantos barcos como encuentra. Un fuerte hace valer más a los defensores.', 'Cada isla da 1 de oro por turno. Los puertos dan 2 más, y 3 en islas de oro. Los astilleros botan hasta 3 barcos por turno. En cada isla caben de 1 a 4 edificios.', 'Las escuelas dan ciencia para tres hallazgos: Velas llega más lejos, Cañones pega más fuerte y Comercio mejora los puertos.', 'Los capitanes guardan la paz los 6 primeros turnos. Aprovéchalos para ocupar las islas vacías.'],
  head: (a, b) => `Turno ${a} de ${b}`, gold: (n, i) => `💰 ${n} (+${i})`, study: (n, i) => `Ciencia ${n} (+${i})`, isles: (n, m) => `Islas ${n} / ${m}`,
  build: { port: 'Puerto', yard: 'Astillero', fort: 'Fuerte', school: 'Escuela', ship: 'Barco' }, tech: { sails: 'Velas', guns: 'Cañones', trade: 'Comercio' }, sail: (n) => `Navegar ${n}`, all: 'Todos', end: 'Fin del turno',
  pick: 'Toca una de tus islas', own: (r, n, s, m) => `${r} de ${n} barcos listos · edificios ${s} / ${m}`, wins: 'Tus barcos deberían ganar', loses: 'Muy pocos barcos para ganar', move: 'Une tus barcos', far: 'Demasiado lejos', peace: (n) => `Paz hasta el turno ${n}`, fog: 'Sin explorar: acércate', none: 'Aquí no hay barcos listos', poor: 'No hay oro suficiente', room: 'No queda sitio ahí', yard: 'Hace falta un astillero; máximo 3 por turno', science: 'No hay ciencia suficiente', took: '¡Isla tomada!', lost: 'El desembarco fracasó', hit: '¡Un rival tomó una de tus islas!',
  won: (n) => `Dominas el mar en el turno ${n}.`, late: 'Se acabaron los turnos.', beaten: 'Un rival domina el mar.',
};
// Chinese
const zh: typeof en = {
  title: '群岛帝国',
  names: ['未知海域', '敌帆初现', '翠绿群岛', '狭窄水道', '三面旗帜', '珊瑚王座', '香料之风', '宿敌', '辽阔天际', '四位船长', '钢铁潮汐', '群岛之主'],
  rules: ['在回合用完前占领足够多的岛屿即可获胜。对手也在争夺同样的目标。', '点自己的一座岛，再点范围内的另一座岛出航。每艘船每回合可航行一次，新船要等到下一回合。', '进攻方的船必须多于防守方，并会损失与对方数量相近的船。堡垒会让防守方更强。', '每座岛每回合产 1 金。港口再加 2 金，在金矿岛上加 3 金。船坞每回合最多下水 3 艘船。每座岛可容纳 1 到 4 座建筑。', '学校产出科技，可用于三项发现：风帆让船航行更远，火炮攻击更强，贸易让港口收入更多。', '前 6 回合各船长保持和平。趁这段时间占领空岛吧。'],
  head: (a, b) => `第 ${a}/${b} 回合`, gold: (n, i) => `💰 ${n}（+${i}）`, study: (n, i) => `科技 ${n}（+${i}）`, isles: (n, m) => `岛屿 ${n} / ${m}`,
  build: { port: '港口', yard: '船坞', fort: '堡垒', school: '学校', ship: '船' }, tech: { sails: '风帆', guns: '火炮', trade: '贸易' }, sail: (n) => `出航 ${n}`, all: '全部', end: '结束回合',
  pick: '点自己的一座岛', own: (r, n, s, m) => `${n} 艘船中 ${r} 艘可用 · 建筑 ${s} / ${m}`, wins: '你的船应该能赢', loses: '船太少，赢不了', move: '与自己的船会合', far: '太远，到不了', peace: (n) => `和平持续到第 ${n} 回合`, fog: '未探索：再靠近些', none: '这里没有可用的船', poor: '金币不足', room: '那里没有空位了', yard: '需要船坞，每回合最多 3 艘', science: '科技不足', took: '占领岛屿！', lost: '登陆失败', hit: '对手夺走了你的一座岛！',
  won: (n) => `你在第 ${n} 回合称霸海洋。`, late: '回合用完了。', beaten: '对手称霸了海洋。',
};

export const STRINGS = { en, es, zh };
