import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Combina seis números con + − × ÷ para llegar al objetivo. Cinco rondas, o la serie diaria.',
  controls: { touch: 'Toca un número, una operación y otro número', keyboard: '1–6 eligen números · flechas y Espacio para lo demás · 0 deshace' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Números pequeños, objetivos hasta 60' },
    normal: { hint: 'Objetivos de 101 a 500 con números grandes' },
    hard: { hint: 'Objetivos hasta 999, un solo número grande' },
  },
};

export default es;
