const en = {
  title: 'Deep Signal',
  names: ['Silent Contact', 'On the Move', 'It Bites', 'Two Voices', 'Short-handed', 'Thick Hull', 'Mixed Pair', 'Wolfpack', 'Fast Boat', 'Iron Twins', 'Two on Two', 'The Deep Fleet'],
  rules: ['Submarines hide under the waves. The coloured squares are every place one could be.', 'Each turn a ship may move up to two squares and do one thing: listen, or throw a charge.', 'Listening says if a submarine is near (within 2 squares), far (3 or 4) or not heard. Impossible squares are crossed off for you.', 'Use two ships in different places: where their answers overlap is where it is.', 'A charge reaches one square. A direct hit does 2 damage, one beside it 1.', 'Submarines move after you, and shoot ships within two squares. A ship that moved is harder to hit, and the shot gives them away.'],
  turn: (a: number, b: number) => `Turn ${a} of ${b}`, ping: '◎ Listen', charge: '✹ Charge', end: 'End turn', cells: (n: number) => (n === 1 ? 'Found it!' : `${n} squares`), sunk: 'Sunk', near: 'near', far: 'far', none: 'nothing',
  aim: 'Tap a square beside the ship', pick: 'Pick a ship, then move or act', acted: 'That ship has acted', reach: 'Too far for this ship', hit: 'Direct hit!', close: 'Close! It’s damaged', miss: 'Nothing there', shot: 'Torpedo! Ship hit', dodge: 'Torpedo missed',
  won: (n: number) => `Sea cleared on turn ${n}.`, time: 'They slipped away.', lost: 'Your ships were sunk.',
};
const es: typeof en = {
  title: 'Deep Signal',
  names: ['Contacto mudo', 'En marcha', 'Muerde', 'Dos voces', 'Faltan manos', 'Casco grueso', 'Pareja mixta', 'La manada', 'Barco veloz', 'Gemelos de hierro', 'Dos contra dos', 'Flota profunda'],
  rules: ['Los submarinos se esconden. Las casillas de color son todos los lugares donde puede haber uno.', 'En cada turno un barco puede mover hasta dos casillas y hacer una cosa: escuchar o lanzar una carga.', 'Al escuchar sabrás si un submarino está cerca (a 2 casillas), lejos (3 o 4) o no se oye. Las casillas imposibles se tachan solas.', 'Usa dos barcos en sitios distintos: donde coincidan sus respuestas, ahí está.', 'Una carga llega a una casilla. El impacto directo hace 2 de daño; al lado, 1.', 'Los submarinos mueven después y disparan a dos casillas. Un barco que se movió es más difícil de alcanzar, y el disparo los delata.'],
  turn: (a, b) => `Turno ${a} de ${b}`, ping: '◎ Escuchar', charge: '✹ Carga', end: 'Fin del turno', cells: (n) => (n === 1 ? '¡Localizado!' : `${n} casillas`), sunk: 'Hundido', near: 'cerca', far: 'lejos', none: 'nada',
  aim: 'Toca una casilla junto al barco', pick: 'Elige un barco y mueve o actúa', acted: 'Ese barco ya actuó', reach: 'Demasiado lejos para este barco', hit: '¡Impacto directo!', close: '¡Cerca! Está dañado', miss: 'No había nada', shot: '¡Torpedo! Barco tocado', dodge: 'El torpedo falló',
  won: (n) => `Mar despejado en el turno ${n}.`, time: 'Se han escapado.', lost: 'Hundieron tus barcos.',
};
// Chinese
const zh: typeof en = {
  title: '深海信号',
  names: ['无声接触', '移动目标', '它会咬人', '两种声音', '人手不足', '厚重船壳', '混合搭档', '狼群', '快艇', '钢铁双子', '二对二', '深海舰队'],
  rules: ['潜艇藏在海浪之下。彩色格子是它可能在的所有位置。', '每回合每艘舰最多移动两格，并做一件事：监听或投深水炸弹。', '监听会告诉你潜艇是近（2 格内）、远（3 或 4 格）还是听不到。不可能的格子会自动划掉。', '用两艘位置不同的舰：它们答案重叠的地方就是潜艇所在。', '炸弹能投到一格外。直接命中造成 2 点伤害，擦边 1 点。', '潜艇在你之后移动，会射击两格内的舰。移动过的舰更难被击中，而开火会暴露它们。'],
  turn: (a, b) => `第 ${a}/${b} 回合`, ping: '◎ 监听', charge: '✹ 投弹', end: '结束回合', cells: (n) => (n === 1 ? '找到了！' : `${n} 格`), sunk: '击沉', near: '近', far: '远', none: '无',
  aim: '点舰旁的一格', pick: '选一艘舰，再移动或行动', acted: '这艘舰已行动过', reach: '这艘舰到不了', hit: '直接命中！', close: '擦边！它受损了', miss: '那里什么也没有', shot: '鱼雷！舰船中弹', dodge: '鱼雷没打中',
  won: (n) => `第 ${n} 回合肃清海域。`, time: '它们溜走了。', lost: '你的舰船全被击沉。',
};

export const STRINGS = { en, es, zh };
