const en = {
  names: ['Two Banners', 'River Country', 'Three Crowns', 'Crossroads', 'Dug In', 'Hungry Wolves', 'Four Corners', 'Iron Pair', 'Crowded Isle', 'The Wide Realm', 'Old Emperor', 'Last Legion'],
  rules: ['You are blue ●. Pick one of your lands with two or more dice, then a neighbour to attack.', 'Both sides roll all their dice. Roll higher and you take the land; otherwise you are left with one die.', 'The percentages show your chance of winning.', 'You get two attacks a turn, plus one for every four lands you have joined together.', 'At the end of your turn you get one new die for each land in your largest joined group.', 'Set a rally land to send a third of the new dice there. Hold three quarters of the map to win.'],
  head: (r: number) => `Round ${r}`, foe: 'Rivals are moving…', orders: (n: number) => `Attacks left: ${n}`, realm: (n: number) => `+${n} dice next`, end: 'End turn', rally: '⚑ Rally here', noRally: '⚑ Clear rally', pick: 'Pick a land with 2+ dice', one: 'One die can’t attack', none: 'No attacks left: end your turn', far: 'Only neighbours can be attacked',
  vs: (a: number, b: number) => `${a} against ${b}`, took: 'Taken!', held: 'They held', won: (n: number) => `Won in ${n} rounds.`, lost: 'Your banners have fallen.',
};
const es: typeof en = {
  names: ['Dos estandartes', 'Tierra de ríos', 'Tres coronas', 'Encrucijada', 'Atrincherados', 'Lobos hambrientos', 'Cuatro esquinas', 'Par de hierro', 'Isla repleta', 'El gran reino', 'Viejo emperador', 'Última legión'],
  rules: ['Eres el azul ●. Elige una tierra tuya con dos dados o más y luego una vecina para atacar.', 'Los dos bandos tiran todos sus dados. Si sacas más, te quedas la tierra; si no, te queda un solo dado.', 'Los porcentajes muestran tu probabilidad de ganar.', 'Tienes dos ataques por turno y uno más por cada cuatro tierras unidas.', 'Al acabar el turno recibes un dado por cada tierra de tu grupo unido más grande.', 'Marca una tierra de reunión para enviar allí un tercio de los dados. Gana con tres cuartos del mapa.'],
  head: (r) => `Ronda ${r}`, foe: 'Mueven los rivales…', orders: (n) => `Ataques: ${n}`, realm: (n) => `+${n} dados luego`, end: 'Fin del turno', rally: '⚑ Reunir aquí', noRally: '⚑ Quitar reunión', pick: 'Elige una tierra con 2+ dados', one: 'Con un dado no se ataca', none: 'Sin ataques: termina el turno', far: 'Solo puedes atacar a vecinas',
  vs: (a, b) => `${a} contra ${b}`, took: '¡Tomada!', held: 'Resistieron', won: (n) => `Ganaste en ${n} rondas.`, lost: 'Tus estandartes han caído.',
};
export const STRINGS = { en, es };
