import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Artillería por turnos: doce duelos de tanques entre colinas, mesetas, nieve y noches de brasas. Lee el viento, revienta el terreno, compra obuses pesados y bombas de racimo y supera a rivales cada vez más certeros. Se guarda cada turno.',
  controls: {
    touch: 'Arrastra hacia atrás desde cualquier parte para apuntar y dar fuerza, luego toca FUEGO; ◀ ▶ para moverte; toca el arma para cambiarla',
    keyboard: 'Izquierda/Derecha apuntan, Arriba/Abajo fuerza, Espacio dispara, Q/E cambian de arma, 1/2 para moverte',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Los rivales apuntan peor' },
    normal: { hint: 'La campaña completa' },
    hard: { hint: 'Rivales más certeros y duros' },
  },
};

export default es;
