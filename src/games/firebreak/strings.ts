const en = {
  title: 'Firebreak',
  names: ['Dry Grass', 'A Breeze', 'Turning Wind', 'Two Fronts', 'Gale', 'Deep Forest', 'River Farms', 'Gusts', 'Three Fires', 'Tinder', 'Scattered Homes', 'The Long Summer'],
  rules: ['Save the houses. Each turn you have a few points of work; when you end the turn, the fire spreads.', 'Orange marks show exactly what will catch fire next. Fire can’t cross bare earth, water, rock or ash.', 'Dig a break: 1 for grass, 2 for trees. Douse a burning square: 3. A water plane (2) soaks five squares, then needs time to refill.', 'Grass catches quickly and burns for one turn. Trees need more heat and burn for three. Houses hold out a little longer.', 'The arrow shows the wind now, and next turn’s. Fire runs with the wind and creeps against it. A strong wind throws sparks across a one-square gap.', 'You can’t fight everything: give up some forest and dig where the fire is going, not where it is.'],
  head: (n: number, may: number) => `Houses ${n} · may lose ${may}`, work: (n: number) => `Work left: ${n}`, dig: 'Dig', douse: 'Douse · 3', plane: 'Plane · 2', wait: (n: number) => `Plane in ${n}`, noPlane: 'No plane here', end: 'End turn', now: 'Wind now', next: 'Next turn', calm: 'calm',
  badDig: 'You can only dig grass or forest', badDouse: 'That isn’t burning', poor: 'Not enough work left', won: (n: number) => (n ? `The fire is out. Houses lost: ${n}.` : 'The fire is out and every house stands.'), lost: 'Too many houses burned.',
};
const es: typeof en = {
  title: 'Firebreak',
  names: ['Hierba seca', 'Una brisa', 'Viento cambiante', 'Dos frentes', 'Vendaval', 'Bosque espeso', 'Granjas del río', 'Ráfagas', 'Tres fuegos', 'Yesca', 'Casas dispersas', 'El largo verano'],
  rules: ['Salva las casas. En cada turno tienes unos puntos de trabajo; al terminarlo, el fuego avanza.', 'Las marcas naranjas muestran justo lo que arderá después. El fuego no cruza tierra desnuda, agua, roca ni ceniza.', 'Cava un cortafuegos: 1 en hierba, 2 en árboles. Apagar una casilla: 3. El avión (2) moja cinco casillas y luego debe recargar.', 'La hierba prende pronto y arde un turno. Los árboles necesitan más calor y arden tres. Las casas aguantan un poco más.', 'La flecha muestra el viento de ahora y el del próximo turno. El fuego corre a favor del viento y apenas avanza en contra. Si es fuerte, las chispas saltan una casilla.', 'No puedes con todo: cede algo de bosque y cava adonde va el fuego, no donde está.'],
  head: (n, may) => `Casas ${n} · puedes perder ${may}`, work: (n) => `Trabajo: ${n}`, dig: 'Cavar', douse: 'Apagar · 3', plane: 'Avión · 2', wait: (n) => `Avión en ${n}`, noPlane: 'Sin avión', end: 'Fin del turno', now: 'Viento', next: 'Después', calm: 'calma',
  badDig: 'Solo puedes cavar hierba o bosque', badDouse: 'Eso no arde', poor: 'No te queda trabajo suficiente', won: (n) => (n ? `Fuego apagado. Casas perdidas: ${n}.` : 'Fuego apagado y todas las casas en pie.'), lost: 'Ardieron demasiadas casas.',
};
// Chinese
const zh: typeof en = {
  title: '防火带',
  names: ['干草', '微风', '风向转变', '两面夹击', '大风', '深林', '河畔农庄', '阵风', '三处火点', '引火物', '零散人家', '漫长夏天'],
  rules: ['保住房屋。每回合你有几点工作量；结束回合时火会蔓延。', '橙色标记准确显示接下来哪里会着火。火越不过裸土、水、岩石和灰烬。', '挖隔离带：草地 1，树林 2。扑灭着火格：3。灭火飞机（2）浇湿五格，之后要时间加水。', '草容易着，烧一回合。树需要更多热量，烧三回合。房屋能多撑一会儿。', '箭头显示当前和下回合的风。火顺风快、逆风慢。强风会让火星越过一格宽的空隙。', '不可能处处救火：放弃部分森林，在火将要去的地方挖，而不是它现在的位置。'],
  head: (n, may) => `房屋 ${n} · 最多损失 ${may}`, work: (n) => `剩余工作：${n}`, dig: '挖掘', douse: '浇水 · 3', plane: '飞机 · 2', wait: (n) => `飞机还需 ${n}`, noPlane: '这里没有飞机', end: '结束回合', now: '当前风向', next: '下回合', calm: '无风',
  badDig: '只能挖草地或树林', badDouse: '那里没着火', poor: '工作点不够', won: (n) => (n ? `火灭了。损失房屋：${n}。` : '火灭了，所有房屋都安然无恙。'), lost: '烧毁的房屋太多了。',
};

export const STRINGS = { en, es, zh };
