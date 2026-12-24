import type { Engine, News, Task } from './logic';

const en = {
  title: 'Siegecraft',
  names: ['Old Timber Fort', 'Hungry Hold', 'The Thin Wall', 'Moat House', 'Poor Country', 'Wild Garrison', 'The Rock', 'Twin Baileys', 'Marsh Castle', 'Full Larder', 'Eagle’s Nest', 'The King’s Own'],
  rules: ['Take the castle before its relief army arrives. Each day you give orders, then press Next day.', 'Put your men to work in tens: chop wood, forage food, dig a tunnel, or guard the camp. Those left over rest and lift spirits.', 'Guards stop raids, and a tight guard keeps food out of the castle until it starves.', 'Build one engine a day. Rams batter the gate, slings hit the part you aim at, ladders and towers help men climb.', 'Tap the gate, wall or tower to aim there. A finished tunnel brings down a large piece of it. Rain stops engines and digging.', 'Storm when your strength beats theirs. Fewer losses earn more stars.'],
  day: (a: number, b: number) => `Day ${a} · relief on day ${b}`, men: 'Men', food: 'Food', wood: 'Wood', spirit: 'Spirits', idle: (n: number) => `Resting: ${n}`,
  tasks: { chop: 'Chop wood', forage: 'Forage', dig: 'Dig tunnel', guard: 'Guard' } as Record<Task, string>, engines: { ladder: 'Ladders', ram: 'Ram', sling: 'Sling', tower: 'Tower' } as Record<Engine, string>, sections: ['Gate', 'Wall', 'Tower'], castle: (g: number, d: number) => `Garrison ${g} · food for ${d} days`, starve: (g: number) => `Garrison ${g} · starving`,
  storm: (a: number, b: number) => `⚔ Storm · ${a} v ${b}`, next: 'Next day', built: 'One engine a day', poor: 'Not enough wood', noDig: 'You can’t tunnel here', noTower: 'Towers can’t cross the moat', nobody: 'Nobody is free', sure: 'They’re stronger. Press again to storm anyway', moat: 'Moat: no tunnels or towers', rock: 'Solid rock: no tunnels',
  news: { rain: () => 'Rain: engines and digging stopped.', sally: (n) => `Raid! ${n} men and an engine lost.`, repelled: () => 'The guard threw back a raid.', hungry: (n) => `No food: ${n} men left the camp.`, starving: () => 'The castle is starving.', tunnel: () => 'The tunnel brought down the stones!', repair: () => '', surrender: () => 'The garrison surrendered.', stormed: () => 'Your men are over the walls!', thrown: (n) => `Thrown back, with ${n} men lost.`, relief: () => 'The relief army has arrived.', broken: () => 'Your army broke up.' } as Record<News['kind'], (n: number) => string>,
  left: (n: number, all: number) => `${n} of ${all} men came through.`,
};
const es: typeof en = {
  title: 'Siegecraft',
  names: ['Fuerte de madera', 'Plaza hambrienta', 'El muro fino', 'Casa del foso', 'Tierra pobre', 'Guarnición brava', 'La roca', 'Doble patio', 'Castillo del pantano', 'Despensa llena', 'Nido de águilas', 'La plaza del rey'],
  rules: ['Toma el castillo antes de que llegue su ejército de socorro. Cada día das órdenes y pulsas Siguiente día.', 'Reparte a tus hombres de diez en diez: cortar leña, buscar comida, cavar un túnel o hacer guardia. Los demás descansan y suben el ánimo.', 'La guardia frena las salidas, y una guardia fuerte impide que entre comida hasta que pasen hambre.', 'Construye una máquina al día. Los arietes golpean la puerta, las catapultas dan donde apuntas, escalas y torres ayudan a trepar.', 'Toca la puerta, el muro o la torre para apuntar. Un túnel acabado derriba un buen trozo. La lluvia para máquinas y túnel.', 'Asalta cuando tu fuerza supere la suya. Menos bajas, más estrellas.'],
  day: (a, b) => `Día ${a} · socorro el día ${b}`, men: 'Hombres', food: 'Comida', wood: 'Madera', spirit: 'Ánimo', idle: (n) => `Descansan: ${n}`,
  tasks: { chop: 'Cortar leña', forage: 'Buscar comida', dig: 'Cavar túnel', guard: 'Guardia' }, engines: { ladder: 'Escalas', ram: 'Ariete', sling: 'Catapulta', tower: 'Torre' }, sections: ['Puerta', 'Muro', 'Torre'], castle: (g, d) => `Guarnición ${g} · comida para ${d} días`, starve: (g) => `Guarnición ${g} · con hambre`,
  storm: (a, b) => `⚔ Asalto · ${a} c ${b}`, next: 'Siguiente día', built: 'Una máquina al día', poor: 'Falta madera', noDig: 'Aquí no se puede cavar', noTower: 'Las torres no cruzan el foso', nobody: 'No queda nadie libre', sure: 'Son más fuertes. Pulsa otra vez para asaltar', moat: 'Foso: sin túneles ni torres', rock: 'Roca viva: sin túneles',
  news: { rain: () => 'Lluvia: máquinas y túnel parados.', sally: (n) => `¡Salida! Pierdes ${n} hombres y una máquina.`, repelled: () => 'La guardia rechazó una salida.', hungry: (n) => `Sin comida: se van ${n} hombres.`, starving: () => 'El castillo pasa hambre.', tunnel: () => '¡El túnel derribó las piedras!', repair: () => '', surrender: () => 'La guarnición se rindió.', stormed: () => '¡Tus hombres han pasado los muros!', thrown: (n) => `Rechazados, con ${n} bajas.`, relief: () => 'Ha llegado el ejército de socorro.', broken: () => 'Tu ejército se deshizo.' },
  left: (n, all) => `Sobrevivieron ${n} de ${all} hombres.`,
};
// Chinese
const zh: typeof en = {
  title: '攻城之道',
  names: ['老木寨', '饥饿要塞', '薄墙', '护城河宅', '贫瘠之地', '狂野守军', '巨岩堡', '双重外庭', '沼泽城堡', '满仓粮食', '鹰巢', '国王亲军'],
  rules: ['在援军到来前攻下城堡。每天下达命令，再点“下一天”。', '以十人为一组分派工作：砍柴、觅食、挖地道或守营。剩下的人休息，提升士气。', '守卫能阻止突袭，严密的守卫还能断绝城堡的粮食，直到他们挨饿。', '每天造一台器械。攻城锤撞大门，投石机打你瞄准的部位，云梯和攻城塔帮助士兵攀爬。', '点大门、城墙或塔楼来瞄准。挖通的地道会让它塌掉一大块。下雨时器械和挖掘都会停止。', '当你的战力超过对方时再强攻。伤亡越少星越多。'],
  day: (a, b) => `第 ${a} 天 · 援军第 ${b} 天到`, men: '人手', food: '食物', wood: '木材', spirit: '士气', idle: (n) => `休息：${n}`,
  tasks: { chop: '砍柴', forage: '觅食', dig: '挖地道', guard: '守卫' }, engines: { ladder: '云梯', ram: '攻城锤', sling: '投石机', tower: '攻城塔' }, sections: ['大门', '城墙', '塔楼'], castle: (g, d) => `守军 ${g} · 粮食够 ${d} 天`, starve: (g) => `守军 ${g} · 正在挨饿`,
  storm: (a, b) => `⚔ 强攻 · ${a} 对 ${b}`, next: '下一天', built: '每天只能造一台', poor: '木材不足', noDig: '这里不能挖地道', noTower: '攻城塔过不了护城河', nobody: '没有空闲人手', sure: '他们更强。再按一次仍要强攻', moat: '护城河：不能挖地道或用攻城塔', rock: '坚硬岩石：不能挖地道',
  news: { rain: () => '下雨：器械和挖掘停止。', sally: (n) => `突袭！损失 ${n} 人和一台器械。`, repelled: () => '守卫击退了突袭。', hungry: (n) => `没有食物：${n} 人离开营地。`, starving: () => '城堡正在挨饿。', tunnel: () => '地道让石墙塌了！', repair: () => '', surrender: () => '守军投降了。', stormed: () => '你的人翻过城墙了！', thrown: (n) => `被击退，损失 ${n} 人。`, relief: () => '援军到了。', broken: () => '你的军队溃散了。' },
  left: (n, all) => `${all} 人中 ${n} 人平安归来。`,
};

export const STRINGS = { en, es, zh };
