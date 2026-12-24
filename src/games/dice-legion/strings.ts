const en = {
  title: 'Dice Legion',
  names: ['Two Banners', 'River Country', 'Three Crowns', 'Crossroads', 'Dug In', 'Hungry Wolves', 'Four Corners', 'Iron Pair', 'Crowded Isle', 'The Wide Realm', 'Old Emperor', 'Last Legion'],
  rules: ['You are blue ●. Pick one of your lands with two or more dice, then a neighbour to attack.', 'Both sides roll all their dice. Roll higher and you take the land; otherwise you are left with one die.', 'The percentages show your chance of winning.', 'You get two attacks a turn, plus one for every four lands you have joined together.', 'At the end of your turn you get one new die for each land in your largest joined group.', 'Set a rally land to send a third of the new dice there. Hold three quarters of the map to win.'],
  head: (r: number) => `Round ${r}`, foe: 'Rivals are moving…', orders: (n: number) => `Attacks left: ${n}`, realm: (n: number) => `+${n} dice next`, end: 'End turn', rally: '⚑ Rally here', noRally: '⚑ Clear rally', pick: 'Pick a land with 2+ dice', one: 'One die can’t attack', none: 'No attacks left: end your turn', far: 'Only neighbours can be attacked',
  vs: (a: number, b: number) => `${a} against ${b}`, took: 'Taken!', held: 'They held', won: (n: number) => `Won in ${n} rounds.`, lost: 'Your banners have fallen.',
};
const es: typeof en = {
  title: 'Dice Legion',
  names: ['Dos estandartes', 'Tierra de ríos', 'Tres coronas', 'Encrucijada', 'Atrincherados', 'Lobos hambrientos', 'Cuatro esquinas', 'Par de hierro', 'Isla repleta', 'El gran reino', 'Viejo emperador', 'Última legión'],
  rules: ['Eres el azul ●. Elige una tierra tuya con dos dados o más y luego una vecina para atacar.', 'Los dos bandos tiran todos sus dados. Si sacas más, te quedas la tierra; si no, te queda un solo dado.', 'Los porcentajes muestran tu probabilidad de ganar.', 'Tienes dos ataques por turno y uno más por cada cuatro tierras unidas.', 'Al acabar el turno recibes un dado por cada tierra de tu grupo unido más grande.', 'Marca una tierra de reunión para enviar allí un tercio de los dados. Gana con tres cuartos del mapa.'],
  head: (r) => `Ronda ${r}`, foe: 'Mueven los rivales…', orders: (n) => `Ataques: ${n}`, realm: (n) => `+${n} dados luego`, end: 'Fin del turno', rally: '⚑ Reunir aquí', noRally: '⚑ Quitar reunión', pick: 'Elige una tierra con 2+ dados', one: 'Con un dado no se ataca', none: 'Sin ataques: termina el turno', far: 'Solo puedes atacar a vecinas',
  vs: (a, b) => `${a} contra ${b}`, took: '¡Tomada!', held: 'Resistieron', won: (n) => `Ganaste en ${n} rondas.`, lost: 'Tus estandartes han caído.',
};
// Chinese
const zh: typeof en = {
  title: '骰子军团',
  names: ['两面旗帜', '河川之国', '三顶王冠', '十字路口', '坚守阵地', '饥饿的狼', '四方角落', '钢铁搭档', '拥挤之岛', '辽阔疆域', '老皇帝', '最后的军团'],
  rules: ['你是蓝色 ●。选一块有两颗以上骰子的领土，再选相邻的领土进攻。', '双方掷出所有骰子。你的点数更大就占领该地；否则你只剩一颗骰子。', '百分比表示你获胜的机会。', '每回合可进攻两次，相连领土每四块再加一次。', '回合结束时，你最大的一片相连领土中每块地带来一颗新骰子。', '设定集结地，三分之一的新骰子会送往那里。占领四分之三的地图即获胜。'],
  head: (r) => `第 ${r} 轮`, foe: '对手行动中…', orders: (n) => `剩余进攻：${n}`, realm: (n) => `下次 +${n} 骰`, end: '结束回合', rally: '⚑ 在此集结', noRally: '⚑ 取消集结', pick: '选一块有 2 颗以上骰子的领土', one: '一颗骰子不能进攻', none: '没有进攻次数了：请结束回合', far: '只能进攻相邻领土',
  vs: (a, b) => `${a} 对 ${b}`, took: '占领！', held: '对方守住了', won: (n) => `用 ${n} 轮获胜。`, lost: '你的旗帜倒下了。',
};

export const STRINGS = { en, es, zh };
