const en = {
  names: ['Silent Contact', 'On the Move', 'It Bites', 'Two Voices', 'Short-handed', 'Thick Hull', 'Mixed Pair', 'Wolfpack', 'Fast Boat', 'Iron Twins', 'Two on Two', 'The Deep Fleet'],
  rules: ['Submarines hide under the waves. The coloured squares are every place one could be.', 'Each turn a ship may move up to two squares and do one thing: listen, or throw a charge.', 'Listening says if a submarine is near (within 2 squares), far (3 or 4) or not heard. Impossible squares are crossed off for you.', 'Use two ships in different places: where their answers overlap is where it is.', 'A charge reaches one square. A direct hit does 2 damage, one beside it 1.', 'Submarines move after you, and shoot ships within two squares. A ship that moved is harder to hit, and the shot gives them away.'],
  turn: (a: number, b: number) => `Turn ${a} of ${b}`, ping: '◎ Listen', charge: '✹ Charge', end: 'End turn', cells: (n: number) => (n === 1 ? 'Found it!' : `${n} squares`), sunk: 'Sunk', near: 'near', far: 'far', none: 'nothing',
  aim: 'Tap a square beside the ship', pick: 'Pick a ship, then move or act', acted: 'That ship has acted', reach: 'Too far for this ship', hit: 'Direct hit!', close: 'Close! It’s damaged', miss: 'Nothing there', shot: 'Torpedo! Ship hit', dodge: 'Torpedo missed',
  won: (n: number) => `Sea cleared on turn ${n}.`, time: 'They slipped away.', lost: 'Your ships were sunk.',
};
const es: typeof en = {
  names: ['Contacto mudo', 'En marcha', 'Muerde', 'Dos voces', 'Faltan manos', 'Casco grueso', 'Pareja mixta', 'La manada', 'Barco veloz', 'Gemelos de hierro', 'Dos contra dos', 'Flota profunda'],
  rules: ['Los submarinos se esconden. Las casillas de color son todos los lugares donde puede haber uno.', 'En cada turno un barco puede mover hasta dos casillas y hacer una cosa: escuchar o lanzar una carga.', 'Al escuchar sabrás si un submarino está cerca (a 2 casillas), lejos (3 o 4) o no se oye. Las casillas imposibles se tachan solas.', 'Usa dos barcos en sitios distintos: donde coincidan sus respuestas, ahí está.', 'Una carga llega a una casilla. El impacto directo hace 2 de daño; al lado, 1.', 'Los submarinos mueven después y disparan a dos casillas. Un barco que se movió es más difícil de alcanzar, y el disparo los delata.'],
  turn: (a, b) => `Turno ${a} de ${b}`, ping: '◎ Escuchar', charge: '✹ Carga', end: 'Fin del turno', cells: (n) => (n === 1 ? '¡Localizado!' : `${n} casillas`), sunk: 'Hundido', near: 'cerca', far: 'lejos', none: 'nada',
  aim: 'Toca una casilla junto al barco', pick: 'Elige un barco y mueve o actúa', acted: 'Ese barco ya actuó', reach: 'Demasiado lejos para este barco', hit: '¡Impacto directo!', close: '¡Cerca! Está dañado', miss: 'No había nada', shot: '¡Torpedo! Barco tocado', dodge: 'El torpedo falló',
  won: (n) => `Mar despejado en el turno ${n}.`, time: 'Se han escapado.', lost: 'Hundieron tus barcos.',
};
export const STRINGS = { en, es };
