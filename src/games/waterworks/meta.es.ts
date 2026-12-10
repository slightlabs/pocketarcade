import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Fontanería',
  description: 'Gira las tuberías hasta que el agua de la bomba llegue a todos los grifos, sin fugas. Recorre treinta tableros en Lotes de tuberías, de los grifos del jardín a las obras de la ciudad con huecos que rodear, ganando estrellas por resolverlos cerca del par, prueba el tablero del día o juega uno rápido al azar.',
  controls: { touch: 'Toca una pieza para girarla en sentido horario', keyboard: 'Flechas para moverte, Espacio gira, 1 pista' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Tablero de 5×5' }, normal: { hint: 'Tablero de 7×7' }, hard: { hint: 'Tablero de 9×9' } },
};

export default es;
