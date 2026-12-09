import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: '¡Náufrago! Recoge madera, sílex, fibra y piedra, fabrica hacha, pico y lanza, mantén una hoguera en las noches frías, asa cangrejos y construye una balsa para escapar. Tres islas, cada una más dura. Se guarda mientras juegas.',
  controls: {
    touch: 'Toca cualquier cosa para ir y recogerla; Fabricar y Comer abajo',
    keyboard: 'Las flechas caminan, Espacio recoge lo que tienes al lado, Q fabrica, E come',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Noches suaves, balsa menor' },
    normal: { hint: 'El viaje completo' },
    hard: { hint: 'Más hambre, más frío, balsa mayor' },
  },
};

export default es;
