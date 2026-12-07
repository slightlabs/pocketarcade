import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un crucigrama de números: rellena cada tramo con cifras distintas del 1 al 9 que sumen su pista.',
  controls: { touch: 'Toca una casilla blanca y luego un número; ⌫ borra', keyboard: 'Flechas para moverte, 1–9 rellenan, 0 o Retroceso borran, Espacio da una pista' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Cuadrícula de 5×5' }, normal: { hint: 'Cuadrícula de 7×7' }, hard: { hint: 'Cuadrícula de 8×8' } },
};

export default es;
