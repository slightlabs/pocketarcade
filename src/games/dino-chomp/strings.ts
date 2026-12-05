const en = {
  status: (world: number, of: number, lives: number, stars: number) => `World ${world}/${of} · ♥ ${lives} · ★ ${stars}`,
  share: (score: number) => `My dino chomped all the way to the space trophy in Dino Chomp! ${score} points`,
  clear: 'Trophy!',
  world: (n: number) => `World ${n}`,
  levels: ['Fern Forest', 'Crumble Cliffs', 'Fierce Forest', 'Star Swirl'],
  clank: 'clank!',
};

const es: typeof en = {
  status: (world, of, lives, stars) => `Mundo ${world}/${of} · ♥ ${lives} · ★ ${stars}`,
  share: (score) => `¡Mi dino llegó mordiendo hasta el trofeo del espacio en Dino Chomp! ${score} puntos`,
  clear: '¡Trofeo!',
  world: (n) => `Mundo ${n}`,
  levels: ['Bosque de Helechos', 'Acantilados', 'Bosque Feroz', 'Remolino de Estrellas'],
  clank: '¡clonc!',
};

export const STRINGS = { en, es };
