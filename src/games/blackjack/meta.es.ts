import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Gánale al crupier acercándote a 21 sin pasarte. Empieza con 100 fichas y mira cuántas te quedan; la pista enseña la estrategia básica.',
  controls: { touch: 'Toca fichas para apostar y Repartir; Pedir, Plantarse, Doblar o Dividir', keyboard: 'Flechas y Espacio eligen; 1 pedir, 2 plantarse, 3 doblar, 4 dividir, Arriba pista' },
  scoreLabel: 'fichas',
  variantsLabel: 'Sesión',
  choices: { '10': { label: '10 manos', hint: 'Una visita rápida' }, '25': { label: '25 manos', hint: 'Una noche larga' } },
};

export default es;
