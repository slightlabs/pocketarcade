import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Araña',
  description: 'Solitario de dos barajas: forma escaleras del rey al as de un mismo palo en diez columnas hasta despejarlas todas.',
  controls: { touch: 'Toca una carta o escalera para moverla, o arrástrala; toca el mazo para repartir diez', keyboard: 'Flechas eligen columna, Espacio mueve, Abajo reparte, Arriba deshace' },
  scoreLabel: 'puntos',
  variantsLabel: 'Palos',
  choices: { '1': { label: '1 palo', hint: 'Todo picas: para empezar' }, '2': { label: '2 palos', hint: 'Picas y corazones' }, '4': { label: '4 palos', hint: 'El reto de verdad' } },
};

export default es;
