const en = {
  title: 'Floodgate',
  names: ['One Dam', 'Wet Week', 'Two Steps', 'Meeting Waters', 'Cloudburst', 'Both Valleys', 'Three Dams', 'Mill Town', 'Long Rains', 'Twin Villages', 'Short Sight', 'The Great Flood'],
  rules: ['Open and close the dams so the towns stay dry. Press Next day to let a day pass.', 'Rain runs into every dam. Each notch on a gate lets 4 water through a day, and it reaches the next place tomorrow.', 'A town floods when more water comes than its banks can hold. Every unit too many is damage.', 'A full dam spills over: that water can’t be stopped, and it harms the dam too.', 'The bars at the top are the rain forecast. Make room before a storm arrives.', 'But don’t empty everything: when the season ends, the dams must hold enough water for summer.'],
  day: (a: number, b: number) => `Day ${a} of ${b}`, harm: (n: number, m: number) => `Damage ${n} / ${m}`, keep: (n: number, m: number) => `Stored ${n} · need ${m}`, rain: 'Rain forecast', next: 'Next day', gate: (n: number) => `Gate ${n}`, soon: (n: number, m: number) => `${n} of ${m} tomorrow`, flood: (n: number) => `Flooded by ${n}!`, spill: (n: number) => `Spilled ${n}!`, sea: 'Sea',
  dry: 'The dams are too empty for summer.', harmed: 'The towns took too much damage.', won: (n: number) => (n ? `Safe, with ${n} damage.` : 'Not a drop out of place.'),
};
const es: typeof en = {
  title: 'Floodgate',
  names: ['Una presa', 'Semana lluviosa', 'Dos escalones', 'Aguas que se juntan', 'Chaparrón', 'Los dos valles', 'Tres presas', 'Pueblo del molino', 'Lluvias largas', 'Pueblos gemelos', 'Poca vista', 'La gran crecida'],
  rules: ['Abre y cierra las presas para que los pueblos sigan secos. Pulsa Siguiente día para avanzar.', 'La lluvia entra en todas las presas. Cada punto de compuerta deja pasar 4 de agua al día, que llega mañana al lugar siguiente.', 'Un pueblo se inunda cuando llega más agua de la que aguantan sus orillas. Cada unidad de más es daño.', 'Una presa llena rebosa: esa agua no se puede parar y también daña la presa.', 'Las barras de arriba son el pronóstico de lluvia. Haz sitio antes de que llegue la tormenta.', 'Pero no lo vacíes todo: al acabar la temporada, las presas deben guardar agua para el verano.'],
  day: (a, b) => `Día ${a} de ${b}`, harm: (n, m) => `Daños ${n} / ${m}`, keep: (n, m) => `Guardado ${n} · hacen falta ${m}`, rain: 'Pronóstico de lluvia', next: 'Siguiente día', gate: (n) => `Nivel ${n}`, soon: (n, m) => `${n} de ${m} mañana`, flood: (n) => `¡Inundado por ${n}!`, spill: (n) => `¡Rebosan ${n}!`, sea: 'Mar',
  dry: 'Las presas están demasiado vacías para el verano.', harmed: 'Los pueblos sufrieron demasiados daños.', won: (n) => (n ? `A salvo, con ${n} de daños.` : 'Ni una gota fuera de su sitio.'),
};
// Chinese
const zh: typeof en = {
  title: '泄洪闸',
  names: ['一座水坝', '潮湿的一周', '两级水坝', '两水相汇', '骤雨', '两座山谷', '三座水坝', '磨坊镇', '连绵阴雨', '双子村', '短期预报', '大洪水'],
  rules: ['开关水坝让城镇保持干燥。点“下一天”过一天。', '雨水流入每座水坝。闸门每开一格，每天放 4 份水，明天流到下一处。', '来水超过河岸容量时城镇就会被淹。每多一份就是一点损失。', '水坝满了会溢出：溢出的水挡不住，还会损伤水坝。', '顶部的柱子是降雨预报。暴雨来之前先腾出空间。', '但不要全放光：雨季结束时，水坝里要有足够的水过夏天。'],
  day: (a, b) => `第 ${a}/${b} 天`, harm: (n, m) => `损失 ${n} / ${m}`, keep: (n, m) => `蓄水 ${n} · 需要 ${m}`, rain: '降雨预报', next: '下一天', gate: (n) => `闸门 ${n}`, soon: (n, m) => `明天 ${n}/${m}`, flood: (n) => `淹水 ${n}！`, spill: (n) => `溢出 ${n}！`, sea: '大海',
  dry: '水坝太空，过不了夏天。', harmed: '城镇损失太大了。', won: (n) => (n ? `平安度过，损失 ${n}。` : '滴水不漏。'),
};

export const STRINGS = { en, es, zh };
