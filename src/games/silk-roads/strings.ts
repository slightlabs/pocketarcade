const en = {
  title: 'Silk Roads',
  names: ['First Caravan', 'Desert Edge', 'Rival House', 'Three Houses', 'Mountain Pass', 'Bazaar Season', 'Long Haul', 'The Schemer', 'Crossroads', 'Four Caravans', 'Sharp Dealers', 'Master of the Road'],
  rules: ['Have more points than every rival when the last round ends.', 'Each turn, claim one road or trade for coins. A road costs as many coins as the number on it, and only its owner can use it.', 'Contracts pay when your own roads join both towns. Any route will do. Tap a contract to see the cheapest one left.', 'Roads also score by themselves: length 1, 2, 3, 4 gives 1, 2, 4, 7 points.', 'A contract you don’t finish costs you half its value. Each one you do finish adds a coin to every trade.', 'Claim the roads with no good way round first. The easy ones can usually wait.'],
  towns: ['Samarkand', 'Bukhara', 'Merv', 'Kashgar', 'Turfan', 'Balkh', 'Herat', 'Khotan', 'Tashkent', 'Aleppo', 'Palmyra', 'Hami', 'Nishapur', 'Petra', 'Xi’an'],
  head: (a: number, b: number) => `Round ${a} of ${b}`, you: 'You', rival: (n: number) => `Rival ${n}`, claim: (n: number) => `Claim · ${n}`, pick: 'Pick a road', trade: (n: number) => `Trade +${n}`, poor: 'Not enough coins', taken: 'That road is taken', wait: 'The rivals are moving…', shut: 'Every way is blocked', away: (n: number) => `${n} to go`, done: 'Done', won: (a: number, b: number) => `${a} points to ${b}.`, pts: (n: number) => `${n} pts`,
};
const es: typeof en = {
  title: 'Silk Roads',
  names: ['Primera caravana', 'Borde del desierto', 'Casa rival', 'Tres casas', 'Paso de montaña', 'Tiempo de bazar', 'Viaje largo', 'El intrigante', 'Encrucijada', 'Cuatro caravanas', 'Mercaderes astutos', 'Rey de la ruta'],
  rules: ['Ten más puntos que todos los rivales al acabar la última ronda.', 'En cada turno, toma un camino o comercia para ganar monedas. Un camino cuesta las monedas que marca, y solo su dueño puede usarlo.', 'Los contratos pagan cuando tus caminos unen los dos pueblos. Vale cualquier ruta. Toca un contrato para ver la más barata que queda.', 'Los caminos también puntúan: de largo 1, 2, 3 y 4 dan 1, 2, 4 y 7 puntos.', 'Un contrato sin acabar te resta la mitad de su valor. Cada uno que acabes suma una moneda a cada comercio.', 'Toma primero los caminos que no tienen buen rodeo. Los fáciles suelen poder esperar.'],
  towns: ['Samarcanda', 'Bujará', 'Merv', 'Kasgar', 'Turfán', 'Balj', 'Herat', 'Jotán', 'Taskent', 'Alepo', 'Palmira', 'Hami', 'Nishapur', 'Petra', 'Xi’an'],
  head: (a, b) => `Ronda ${a} de ${b}`, you: 'Tú', rival: (n) => `Rival ${n}`, claim: (n) => `Tomar · ${n}`, pick: 'Elige un camino', trade: (n) => `Comerciar +${n}`, poor: 'No tienes monedas suficientes', taken: 'Ese camino ya tiene dueño', wait: 'Los rivales mueven…', shut: 'Todo está bloqueado', away: (n) => `Faltan ${n}`, done: 'Hecho', won: (a, b) => `${a} puntos a ${b}.`, pts: (n) => `${n} pts`,
};
// Chinese
const zh: typeof en = {
  title: '丝绸之路',
  names: ['第一支商队', '沙漠边缘', '对手商号', '三家商号', '山口', '集市季节', '长途跋涉', '谋略家', '十字路口', '四支商队', '精明商人', '商路之主'],
  rules: ['最后一轮结束时，分数要超过所有对手。', '每回合占领一条路，或交易换金币。道路的价格就是它上面的数字，只有主人能使用。', '自己的道路连通契约的两座城镇时即可得分，走哪条路线都行。点契约查看剩余最便宜的路线。', '道路本身也计分：长度 1、2、3、4 分别得 1、2、4、7 分。', '没完成的契约会扣一半分值。每完成一份，每次交易多得一枚金币。', '先占没有合适绕路的道路，容易的通常可以等等。'],
  towns: ['撒马尔罕', '布哈拉', '梅尔夫', '喀什', '吐鲁番', '巴尔赫', '赫拉特', '和田', '塔什干', '阿勒颇', '帕尔米拉', '哈密', '内沙布尔', '佩特拉', '西安'],
  head: (a, b) => `第 ${a}/${b} 轮`, you: '你', rival: (n) => `对手 ${n}`, claim: (n) => `占领 · ${n}`, pick: '选一条路', trade: (n) => `交易 +${n}`, poor: '金币不足', taken: '那条路已被占领', wait: '对手行动中…', shut: '所有路线都被堵死', away: (n) => `还差 ${n}`, done: '完成', won: (a, b) => `${a} 分对 ${b} 分。`, pts: (n) => `${n} 分`,
};

export const STRINGS = { en, es, zh };
