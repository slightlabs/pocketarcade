import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Cuida el faro en noches de niebla y lleva los barcos a puerto. Arrastra para girar el haz: un barco iluminado ve las rocas y va hacia el puerto, y su capitán recuerda el rumbo unos segundos más. Los barcos a oscuras se desvían y frenan, y las rocas siguen ocultas hasta que tu haz pasa por encima. Toca el faro para cambiar entre un haz amplio y uno largo y enfocado. Quince noches de niebla creciente, viento y tormentas eléctricas, tres estrellas cada una. Se guarda solo.',
  controls: {
    touch: 'Arrastra para girar el haz; toca el faro para enfocarlo',
    keyboard: 'Izquierda/derecha giran el haz, Espacio o arriba/abajo cambian amplio y enfocado',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Mar más tranquilo' },
    normal: { hint: 'Una noche de farero' },
    hard: { hint: 'Mar agitado' },
  },
};

export default es;
