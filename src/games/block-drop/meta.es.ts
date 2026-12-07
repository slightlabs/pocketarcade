import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'El clásico juego de piezas que caen. Apila tetróminos, limpia líneas y sobrevive a la caída cada vez más rápida.',
  controls: {
    touch: 'Desliza para moverte, hacia arriba para girar, toca para soltar · toca RESERVA para guardar una pieza',
    keyboard: '← → mover, ↑ girar, ↓ caída suave, Espacio suelta, Q reserva, E gira al revés',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Caída más lenta, más tiempo para pensar' },
    normal: { hint: 'El ritmo clásico' },
    hard: { hint: 'Las piezas caen más rápido' },
  },
};

export default es;
