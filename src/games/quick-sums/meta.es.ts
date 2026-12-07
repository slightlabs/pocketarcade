import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Sesenta segundos de cálculo mental: tablas, cuentas variadas o fracciones. Mantén la racha.',
  controls: { touch: 'Toca el teclado numérico (la respuesta se comprueba sola) o una de las cuatro respuestas', keyboard: 'Escribe la respuesta · Retroceso corrige un dígito · 1–4 en fracciones' },
  scoreLabel: 'puntos',
  variantsLabel: 'Práctica',
  choices: {
    tables: { label: 'Tablas', hint: 'Tablas de multiplicar y sus divisiones' },
    mixed: { label: 'Mixto', hint: '+ − × ÷, cada vez más difícil' },
    fractions: { label: 'Fracciones', hint: 'Simplifica, suma y calcula partes de números' },
  },
};

export default es;
