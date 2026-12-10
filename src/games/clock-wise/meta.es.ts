import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Aprende a leer la hora: mira el reloj, elige la hora y descubre cómo la delata cada aguja. Pasa Un día fuera con doce momentos, del despertar a la cama, leyendo relojes y poniéndolos en hora arrastrando las agujas, con estrellas en cada momento, o haz la prueba clásica.',
  controls: { touch: 'Toca una de las cuatro horas', keyboard: '1–4 responden · también flechas y Espacio' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'En punto, y media, y luego los cuartos' },
    normal: { hint: 'Cuartos y de cinco en cinco; luego, la hora después' },
    hard: { hint: 'Cualquier minuto, y la hora después' },
  },
};

export default es;
