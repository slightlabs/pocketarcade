const en = {
  title: 'Frostline',
  names: ['First Snow', 'Two Villages', 'The Guns', 'Frozen Lakes', 'Combined Arms', 'Spearhead', 'Barrage', 'Counterblow', 'Ice Road', 'Four Towns', 'Cauldron', 'Last Winter'],
  rules: ['You are blue. Hold every town ★ through the enemy’s next turn, before your turns run out.', 'Tap a unit, then a marked hex to move, or an enemy in range to attack. Tap the enemy once for a forecast, twice to attack.', 'Infantry ▮ are solid in defence, tanks ◆ are fast and strong, guns ● fire two hexes without being hit back.', 'A unit must be joined to its depot ⌂ by land you hold. Cut off, it loses 2 strength a turn, fights at half power and takes extra damage.', 'So don’t just attack: drive round behind them and cut their supply line.', 'Each friend beside the target adds 1 damage. Forest and towns give cover. Units rest to recover.'],
  you: 'Your turn', foe: 'Enemy turn…', turn: (a: number, b: number) => `Turn ${a}/${b}`, towns: (a: number, b: number) => `Towns ★ ${a} of ${b}`, hold: 'Hold them through the enemy’s turn!', end: 'End turn', line: 'Supply',
  kinds: { i: 'Infantry', t: 'Tanks', g: 'Guns' }, hp: (n: number) => `strength ${n}`, cut: 'CUT OFF', fc: (d: number, b: number) => `Deal ${d}, take ${b}. Tap again to attack`, pick: 'Tap one of your units', far: 'Out of reach', done: 'That unit is finished for this turn',
  won: (n: number) => (n ? `Towns held. Units lost: ${n}.` : 'Towns held without losing a unit.'), time: 'Out of time.', lost: 'Your force was broken.',
};
const es: typeof en = {
  title: 'Frostline',
  names: ['Primera nieve', 'Dos aldeas', 'Los cañones', 'Lagos helados', 'Armas combinadas', 'Punta de lanza', 'Cortina de fuego', 'Contragolpe', 'Camino de hielo', 'Cuatro pueblos', 'La bolsa', 'Último invierno'],
  rules: ['Eres el azul. Conserva todos los pueblos ★ durante el turno enemigo antes de quedarte sin turnos.', 'Toca una unidad y luego un hexágono marcado para mover, o un enemigo a tiro. Un toque muestra el pronóstico; dos, atacan.', 'La infantería ▮ defiende bien, los tanques ◆ son rápidos y fuertes, los cañones ● disparan a dos hexágonos sin recibir respuesta.', 'Cada unidad debe estar unida a su depósito ⌂ por terreno tuyo. Aislada, pierde 2 de fuerza por turno, lucha a la mitad y sufre más.', 'No te limites a atacar: rodéalos y corta su línea de suministro.', 'Cada amigo junto al blanco suma 1 de daño. El bosque y los pueblos cubren. Descansar recupera fuerza.'],
  you: 'Te toca', foe: 'Turno enemigo…', turn: (a, b) => `Turno ${a}/${b}`, towns: (a, b) => `Pueblos ★ ${a} de ${b}`, hold: '¡Aguanta durante el turno enemigo!', end: 'Fin del turno', line: 'Suministro',
  kinds: { i: 'Infantería', t: 'Tanques', g: 'Cañones' }, hp: (n) => `fuerza ${n}`, cut: 'AISLADA', fc: (d, b) => `Haces ${d}, recibes ${b}. Toca otra vez`, pick: 'Toca una de tus unidades', far: 'Fuera de alcance', done: 'Esa unidad ya ha terminado',
  won: (n) => (n ? `Pueblos tomados. Unidades perdidas: ${n}.` : 'Pueblos tomados sin perder unidades.'), time: 'Se acabó el tiempo.', lost: 'Tu fuerza fue deshecha.',
};
// Chinese
const zh: typeof en = {
  title: '冰封战线',
  names: ['初雪', '两座村庄', '火炮', '冰封湖泊', '诸兵种合成', '矛头', '炮火覆盖', '反击', '冰路', '四座城镇', '包围圈', '最后的冬天'],
  rules: ['你是蓝方。在回合用完前占领所有城镇 ★，并守住敌方的下一回合。', '点部队，再点标出的六边格移动，或点射程内的敌人攻击。点一次看预测，点两次攻击。', '步兵 ▮ 防守稳固，坦克 ◆ 又快又强，火炮 ● 能打两格且不会被还击。', '部队必须通过己方土地与补给站 ⌂ 相连。被切断后每回合损失 2 战力，攻击减半，受到的伤害更多。', '所以别只顾正面进攻：绕到敌后切断补给线。', '目标旁每有一支友军，伤害 +1。森林和城镇提供掩护。部队休整可恢复。'],
  you: '你的回合', foe: '敌方回合…', turn: (a, b) => `第 ${a}/${b} 回合`, towns: (a, b) => `城镇 ★ ${a}/${b}`, hold: '守住敌方的这个回合！', end: '结束回合', line: '补给',
  kinds: { i: '步兵', t: '坦克', g: '火炮' }, hp: (n) => `战力 ${n}`, cut: '补给被切断', fc: (d, b) => `造成 ${d}，承受 ${b}。再点一次攻击`, pick: '点一支自己的部队', far: '够不着', done: '这支部队本回合已行动完',
  won: (n) => (n ? `守住城镇。损失部队：${n}。` : '守住城镇，未损一兵。'), time: '时间到了。', lost: '你的部队被击溃。',
};

export const STRINGS = { en, es, zh };
