import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Nonograma',
  description: 'Usa las pistas numéricas para saber qué casillas van rellenas y descubrir el dibujo oculto. Completa el Libro de dibujos con veinticuatro dibujos, de un corazón a un castillo, que se colorean al resolverlos, con estrellas si no usas pistas. O prueba la cuadrícula del día, o un patrón rápido al azar. Todo se resuelve con lógica.',
  controls: { touch: 'Toca o arrastra por una fila o columna para rellenar; cambia a Marcar para las vacías', keyboard: 'Flechas para moverte, Espacio usa la herramienta, 1 rellena, 2 marca, 3 pista' },
  scoreLabel: 'puntos',
  variantsLabel: 'Tamaño',
  choices: { '5': { hint: 'Para calentar' }, '8': { hint: 'Un buen reto' }, '10': { hint: 'Un patrón grande' } },
};

export default es;
