import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una campaña de batallas en tiempo real por carriles. Dos castillos frente a frente en tres carriles. El oro fluye; envía infantes, arqueros, lanceros, caballeros, magos, clérigos y arietes por los carriles donde hagan falta. Las lanzas vencen a los caballeros, los caballeros arrollan a los arqueros, los magos dispersan multitudes y los arietes ignoran a todos para derribar las murallas. Lanza andanadas de flechas, gana estrellas en veinticuatro batallas por cuatro regiones y mejora tu ejército entre combates. Se guarda solo.',
  controls: {
    touch: 'Toca una carta de unidad y luego un carril para enviarla; la carta de diana lanza flechas donde toques',
    keyboard: 'Izquierda/derecha eligen carta, arriba/abajo eligen carril, Espacio la envía',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Un tesoro enemigo más lento' },
    normal: { hint: 'Una guerra justa' },
    hard: { hint: 'Un enemigo más rico y duro' },
  },
};

export default es;
