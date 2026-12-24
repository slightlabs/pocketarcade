const en = {
  title: 'Majority',
  names: ['Town Council', 'Harbour Race', 'Close Call', 'County Lines', 'The Debate', 'Split Vote', 'Capital Hopes', 'Northern Swing', 'Snap Election', 'The Long Trail', 'Uphill', 'The Nation Decides'],
  rules: ['Win more than half of the seats by the last week. A district’s whole seat count goes to whoever leads there.', 'Rally: a big push in one district, but half of it fades each week. Best at the very end.', 'Canvass: a small push in one district that lasts.', 'Adverts move one group of voters everywhere, and annoy their opposites a little: workers and business, young and old. Repeats in a week do less.', 'The coloured strip shows who lives in a district. Win the groups that fill the close ones.', 'Landslides waste money. Spend where a small push changes who leads. You can save up to two weeks of funds.'],
  head: (w: number, n: number) => `Week ${w} of ${n}`, groups: ['Workers', 'Young', 'Business', 'Elders'], seats: (n: number, m: number) => `Seats ${n} · need ${m}`, rally: 'Rally · 5', doors: 'Canvass · 3', ad: 'Adverts · 4 each', funds: (n: number) => `💰 ${n}`, end: 'End the week', vote: 'Hold the vote', poor: 'Not enough funds', rival: 'Rival last week:', quiet: 'The rival is ahead for now. Plan well!',
  won: (n: number, m: number) => `You won ${n} of ${m} seats.`,
};
const es: typeof en = {
  title: 'Majority',
  names: ['Concejo del pueblo', 'Carrera del puerto', 'Por los pelos', 'Comarcas', 'El debate', 'Voto dividido', 'Sueños de capital', 'Giro al norte', 'Elecciones exprés', 'La larga campaña', 'Cuesta arriba', 'Decide el país'],
  rules: ['Gana más de la mitad de los escaños antes de la última semana. Quien lidera un distrito se lleva todos sus escaños.', 'Mitin: gran empujón en un distrito, pero cada semana pierde la mitad. Mejor al final.', 'Puerta a puerta: un empujón pequeño en un distrito, que dura.', 'Los anuncios mueven a un grupo en todas partes y molestan un poco a sus opuestos: obreros y empresas, jóvenes y mayores. Repetir en la semana rinde menos.', 'La franja de colores muestra quién vive en cada distrito. Gana a los grupos que llenan los más reñidos.', 'Ganar por mucho es tirar dinero. Gasta donde un empujón cambie al líder. Puedes ahorrar hasta dos semanas de fondos.'],
  head: (w, n) => `Semana ${w} de ${n}`, groups: ['Obreros', 'Jóvenes', 'Empresas', 'Mayores'], seats: (n, m) => `Escaños ${n} · hacen falta ${m}`, rally: 'Mitin · 5', doors: 'Puerta a puerta · 3', ad: 'Anuncios · 4 cada uno', funds: (n) => `💰 ${n}`, end: 'Acabar la semana', vote: 'Ir a votar', poor: 'No hay fondos suficientes', rival: 'El rival, la semana pasada:', quiet: 'El rival va por delante. ¡Planea bien!',
  won: (n, m) => `Ganaste ${n} de ${m} escaños.`,
};
// Chinese
const zh: typeof en = {
  title: '过半票数',
  names: ['镇议会', '港口之争', '难分胜负', '郡界之间', '辩论', '分裂选票', '首府之望', '北方摇摆', '提前大选', '漫漫选战', '逆风而行', '举国抉择'],
  rules: ['在最后一周前赢得过半席位。选区的全部席位归领先者所有。', '造势：在一个选区大力推动，但每周会消退一半。最后关头用最好。', '拜票：在一个选区小幅推动，但会一直保留。', '广告：影响各地的同一选民群体，并稍微惹恼对立群体：工人与商界，青年与长者。同一周重复投放效果会变弱。', '彩色条显示选区的居民构成。争取那些在胶着选区里占多数的群体。', '大胜是浪费钱。把钱花在小小推动就能改变领先者的地方。最多可以攒两周的经费。'],
  head: (w, n) => `第 ${w}/${n} 周`, groups: ['工人', '青年', '商界', '长者'], seats: (n, m) => `席位 ${n} · 需要 ${m}`, rally: '造势 · 5', doors: '拜票 · 3', ad: '广告 · 每次 4', funds: (n) => `💰 ${n}`, end: '结束本周', vote: '开始投票', poor: '经费不足', rival: '对手上周：', quiet: '对手暂时领先，好好计划！',
  won: (n, m) => `你赢得了 ${m} 席中的 ${n} 席。`,
};

export const STRINGS = { en, es, zh };
