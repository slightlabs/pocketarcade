import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un autobattler del bosque. Compra criaturas, fusiona tres iguales en rangos más fuertes, forma familias con bonificaciones y mira a tu banda luchar veinte rondas contra ejércitos rivales. Se guarda mientras juegas.',
  controls: {
    touch: 'Toca una criatura de la tienda para comprarla; arrástrala o tócala al campo; ¡Luchar! empieza la batalla',
    keyboard: 'Las flechas eligen, Espacio actúa, Q renueva la tienda, E sube de nivel',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales más débiles, más vida' },
    normal: { hint: 'Una lucha justa' },
    hard: { hint: 'Rivales más duros, menos vida' },
  },
};

export default es;
