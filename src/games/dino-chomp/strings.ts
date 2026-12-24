const en = {
  status: (world: number, stage: number, lives: number, stars: number) => `World ${world}-${stage} · ♥ ${lives} · ★ ${stars}`,
  share: (score: number) => `My dino chomped all the way to the space trophy in Dino Chomp! ${score} points`,
  clear: 'Trophy!',
  world: (world: number, stage: number) => `World ${world}-${stage}`,
  levels: [
    'Fern Forest', 'Mossy Logs', 'Treetop Trail',
    'Crumble Cliffs', 'Windy Ledges', 'Eagle Peak',
    'Fierce Forest', 'Ember Hollow', 'Blaze Grove',
    'Star Swirl', 'Moon Craters', 'Comet Run',
  ],
  clank: 'clank!',
};

const es: typeof en = {
  status: (world, stage, lives, stars) => `Mundo ${world}-${stage} · ♥ ${lives} · ★ ${stars}`,
  share: (score) => `¡Mi dino llegó mordiendo hasta el trofeo del espacio en Dino Chomp! ${score} puntos`,
  clear: '¡Trofeo!',
  world: (world, stage) => `Mundo ${world}-${stage}`,
  levels: [
    'Bosque de Helechos', 'Troncos de Musgo', 'Sendero de las Copas',
    'Acantilados', 'Cornisas del Viento', 'Pico del Águila',
    'Bosque Feroz', 'Hondonada de Brasas', 'Arboleda en Llamas',
    'Remolino de Estrellas', 'Cráteres Lunares', 'Carrera de Cometas',
  ],
  clank: '¡clonc!',
};

// Chinese
const zh: typeof en = {
  status: (world, stage, lives, stars) => `世界 ${world}-${stage} · ♥ ${lives} · ★ ${stars}`,
  share: (score) => `我的恐龙在《恐龙大口咬》里一路咬到了太空奖杯！${score} 分`,
  clear: '奖杯！',
  world: (world, stage) => `世界 ${world}-${stage}`,
  levels: [
    '蕨类森林', '苔藓原木', '树顶小径',
    '崩塌悬崖', '大风岩架', '鹰之峰',
    '烈焰森林', '余烬洼地', '火光林地',
    '星之漩涡', '月球陨坑', '彗星飞奔',
  ],
  clank: '当！',
};

export const STRINGS = { en, es, zh };
