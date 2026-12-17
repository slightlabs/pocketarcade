const en = {
  names: ['The Novice', 'Morning Bell', 'Stone Pillar', 'Few Words', 'The Second Move', 'Twin Pillars', 'Old Student', 'Side Gates', 'Silent Hall', 'The Pillar Keeper', 'Master’s Right Hand', 'The Grandmaster'],
  rules: ['Take the rival master, or walk your own master onto the rival’s gate.', 'You and your rival hold two scrolls each. A scroll shows where a piece may step from the dark square.', 'After you use a scroll, it goes to the middle and you take the one lying there. Your rival picks yours up next.', 'So every move you make, you also give away. Look at what your rival could do with it.', 'Tap a scroll, tap a piece, then tap a lit square. Pieces can jump over others, but nobody can stand on a pillar.', 'Pupils left at the end earn stars. After 40 moves each, the duel is a draw.'],
  scrolls: ['Lantern', 'Arrow', 'Fork', 'Bridge', 'Tortoise', 'Windmill', 'Wings', 'East Gate', 'West Gate', 'Heron', 'Willow', 'Serpent', 'River', 'Anchor', 'Antlers', 'Comet'],
  you: 'Your turn', rival: 'The rival is thinking…', pick: 'Tap a piece', go: 'Tap a lit square', stuck: 'No move possible: give up a scroll', pass: 'Give up this scroll', spare: 'Next', foe: 'Rival',
  how: { master: 'You took the rival master.', gate: 'Your master reached the gate.' }, lost: { master: 'Your master was taken.', gate: 'The rival master reached your gate.', draw: 'A draw. Nobody won.' },
};
const es: typeof en = {
  names: ['El novato', 'Campana del alba', 'Pilar de piedra', 'Pocas palabras', 'El segundo turno', 'Pilares gemelos', 'Alumno veterano', 'Puertas laterales', 'Sala silenciosa', 'La guardia del pilar', 'Mano derecha', 'Gran maestría'],
  rules: ['Captura al maestro rival o lleva a tu maestro hasta la puerta contraria.', 'Cada cual tiene dos pergaminos. El pergamino muestra adónde puede ir una pieza desde la casilla oscura.', 'Al usar un pergamino, pasa al centro y tú recoges el que estaba ahí. Tu rival recogerá el tuyo después.', 'Así que cada jugada que haces también la regalas. Mira qué podría hacer tu rival con ella.', 'Toca un pergamino, una pieza y una casilla iluminada. Se puede saltar sobre otras piezas, pero nadie puede pisar un pilar.', 'Los alumnos que te queden dan estrellas. Tras 40 jugadas por lado, el duelo acaba en tablas.'],
  scrolls: ['Farol', 'Flecha', 'Horquilla', 'Puente', 'Tortuga', 'Molino', 'Alas', 'Puerta este', 'Puerta oeste', 'Garza', 'Sauce', 'Serpiente', 'Río', 'Ancla', 'Astas', 'Cometa'],
  you: 'Tu turno', rival: 'El rival piensa…', pick: 'Toca una pieza', go: 'Toca una casilla iluminada', stuck: 'No puedes mover: cede un pergamino', pass: 'Ceder este pergamino', spare: 'Siguiente', foe: 'Rival',
  how: { master: 'Capturaste al maestro rival.', gate: 'Tu maestro llegó a la puerta.' }, lost: { master: 'Capturaron a tu maestro.', gate: 'El maestro rival llegó a tu puerta.', draw: 'Tablas. No ganó nadie.' },
};
export const STRINGS = { en, es };
