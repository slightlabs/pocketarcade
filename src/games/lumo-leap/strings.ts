const en = {
  status: (world: number, of: number, lives: number, sparks: number) => `World ${world}/${of} · ♥ ${lives} · ✦ ${sparks}`,
  share: (score: number) => `I reached the top of Beacon Summit in Lumo Leap! ${score} points`,
  clear: 'World clear!',
  world: (n: number) => `World ${n}`,
  levels: ['First Light', 'Mossy Steps', 'Wisp Hollow', 'Thorn Ridge', 'Beacon Summit'],
};

const es: typeof en = {
  status: (world, of, lives, sparks) => `Mundo ${world}/${of} · ♥ ${lives} · ✦ ${sparks}`,
  share: (score) => `¡Llegué a lo alto de la Cumbre del Faro en Lumo Leap! ${score} puntos`,
  clear: '¡Mundo superado!',
  world: (n) => `Mundo ${n}`,
  levels: ['Primera Luz', 'Escalones de Musgo', 'Hondonada de Luces', 'Cresta de Espinas', 'Cumbre del Faro'],
};

export const STRINGS = { en, es };
