import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una aventura de colección de criaturas. Elige a tu primer compañero y explora ocho regiones para luchar y atrapar criaturas salvajes con faroles. Dieciocho especies de llama, marea, hoja, chispa, roca y viento, que evolucionan al nivel 14. Los combates por turnos dependen de los elementos, las mejoras, las quemaduras y los cambios oportunos. Forma un equipo de cuatro, descansa en el campamento y vence a cada guardián regional para ser campeón. Se guarda solo.',
  controls: {
    touch: 'Toca Luchar, Mochila, Equipo o Huir, y luego un movimiento u objeto; toca para seguir leyendo',
    keyboard: 'Las flechas recorren los botones, Espacio elige',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Criaturas y guardianes dos niveles más bajos' },
    normal: { hint: 'Un viaje justo' },
    hard: { hint: 'Criaturas y guardianes dos niveles más altos' },
  },
};

export default es;
