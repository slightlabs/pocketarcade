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

export const STRINGS = { en, es };
