const en = {
  title: 'Fever Map',
  names: ['Patient Zero', 'Market Road', 'Two Sparks', 'Busy Roads', 'Fast Mover', 'The Grave One', 'Three at Once', 'Travellers', 'Wildfire', 'Dark Winter', 'Every Road Open', 'Pandemic'],
  rules: ['Stop the fever before it takes too many lives. Act, then press Next day.', 'The number in each town is how many are sick. They infect their neighbours, and carry it along open roads.', 'Tap a town to choose it. A clinic cures 7 people a day there and halves the deaths. A vaccine drive protects 40.', 'Tap a road’s dot to close it or open it. Each closed road costs 1 money a day, so close few and well.', 'A laboratory works towards a cure: at 100% the fever is beaten everywhere.', 'It grows by doubling. Stamp out small outbreaks early, and guard the towns that link many others.'],
  day: (d: number) => `Day ${d}`, dead: (n: number, m: number) => `Deaths ${n} / ${m}`, sick: (n: number) => `Sick ${n}`, money: (n: number, i: number) => `${n} (${i >= 0 ? '+' : ''}${i})`, cure: (n: number) => `Cure ${n}%`, clinic: 'Clinic · 9', vaccine: 'Vaccinate · 6', lab: (n: number) => `Lab · 12 (${n}/3)`, next: 'Next day',
  info: (p: number, s: number, v: number) => `${p} people · ${s} sick · ${v} safe`, pick: 'Tap a town, or a road’s dot to close it', poor: 'Not enough money', full: 'Nothing more to do there', broke: 'You can’t afford to close more roads', won: 'The last patient has recovered.', cured: 'The cure is ready!', lost: 'The fever took too many lives.',
};
const es: typeof en = {
  title: 'Fever Map',
  names: ['Paciente cero', 'Camino del mercado', 'Dos chispas', 'Caminos llenos', 'Contagio veloz', 'La más grave', 'Tres a la vez', 'Viajeros', 'Como la pólvora', 'Invierno oscuro', 'Todo abierto', 'Pandemia'],
  rules: ['Frena la fiebre antes de que se cobre demasiadas vidas. Actúa y pulsa Siguiente día.', 'El número de cada pueblo son sus enfermos. Contagian a sus vecinos y la llevan por los caminos abiertos.', 'Toca un pueblo para elegirlo. Una clínica cura a 7 al día y reduce las muertes a la mitad. Una campaña de vacunas protege a 40.', 'Toca el punto de un camino para cerrarlo o abrirlo. Cada cierre cuesta 1 al día: cierra pocos y bien.', 'Un laboratorio busca la cura: al 100% la fiebre queda vencida en todas partes.', 'Crece doblándose. Apaga pronto los brotes pequeños y protege los pueblos que unen a muchos otros.'],
  day: (d) => `Día ${d}`, dead: (n, m) => `Muertes ${n} / ${m}`, sick: (n) => `Enfermos ${n}`, money: (n, i) => `${n} (${i >= 0 ? '+' : ''}${i})`, cure: (n) => `Cura ${n}%`, clinic: 'Clínica · 9', vaccine: 'Vacunar · 6', lab: (n) => `Laboratorio · 12 (${n}/3)`, next: 'Siguiente día',
  info: (p, s, v) => `${p} personas · ${s} enfermas · ${v} a salvo`, pick: 'Toca un pueblo, o el punto de un camino', poor: 'No hay dinero suficiente', full: 'Ahí no se puede hacer más', broke: 'No puedes pagar más cierres', won: 'El último paciente se ha curado.', cured: '¡La cura está lista!', lost: 'La fiebre se cobró demasiadas vidas.',
};
// Chinese
const zh: typeof en = {
  title: '疫情地图',
  names: ['零号病人', '集市路', '两处火星', '繁忙道路', '传播飞快', '重症来袭', '三地同发', '旅人', '野火燎原', '黑暗冬天', '条条大路', '大流行'],
  rules: ['在疫情夺走太多生命前阻止它。行动后点“下一天”。', '每座城镇里的数字是病人数。他们会传染身边的人，并沿开放的道路传播。', '点城镇选中它。诊所每天在当地治愈 7 人，死亡减半。接种一次可保护 40 人。', '点道路上的圆点封闭或开放。每条封闭的路每天花 1 钱，要封得少而准。', '实验室研发解药：达到 100% 就能在各地战胜疫情。', '疫情会成倍增长。尽早扑灭小规模暴发，并守住连接众多地方的城镇。'],
  day: (d) => `第 ${d} 天`, dead: (n, m) => `死亡 ${n} / ${m}`, sick: (n) => `病人 ${n}`, money: (n, i) => `${n}（${i >= 0 ? '+' : ''}${i}）`, cure: (n) => `解药 ${n}%`, clinic: '诊所 · 9', vaccine: '接种 · 6', lab: (n) => `实验室 · 12（${n}/3）`, next: '下一天',
  info: (p, s, v) => `${p} 人 · ${s} 病 · ${v} 安全`, pick: '点城镇，或点道路圆点封路', poor: '钱不够', full: '那里已经没什么可做', broke: '没钱再封更多路了', won: '最后一位病人康复了。', cured: '解药研制成功！', lost: '疫情夺走了太多生命。',
};

export const STRINGS = { en, es, zh };
