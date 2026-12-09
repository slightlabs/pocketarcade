import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Conquista de islas hexagonales en ocho islas. Tu tierra da oro y tus soldados cuestan mantenimiento. Recluta milicianos, únelos en lanceros, caballeros y campeones, levanta torres y derrota a las casas rivales tomando sus capitales. Se guarda cada turno.',
  controls: {
    touch: 'Toca un soldado y luego una casilla resaltada; Reclutar y Torre y luego toca tu tierra; Fin de turno al terminar',
    keyboard: 'Las flechas mueven el cursor, Espacio selecciona, 1 recluta, 2 torre, 3 fin de turno',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales más débiles, más oro' },
    normal: { hint: 'La campaña completa' },
    hard: { hint: 'Rivales más ricos y fieros' },
  },
};

export default es;
