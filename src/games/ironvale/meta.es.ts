import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Construye un ferrocarril de mercancías en tres regiones. Tiende vías sobre colinas y ríos, pon estaciones junto a granjas, bosques y minas, lleva trenes a los molinos y después harina, tablones y acero a los pueblos antes del plazo. Se guarda mientras juegas.',
  controls: {
    touch: 'Elige una herramienta y arrastra para tender vía o toca para construir estaciones; toca dos estaciones para poner un tren',
    keyboard: 'Las flechas mueven el cursor, Espacio construye (Espacio otra vez termina la vía), 1–4 o Q/E eligen herramienta, 5 cambia la velocidad',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más dinero, metas menores' },
    normal: { hint: 'La campaña completa' },
    hard: { hint: 'Presupuesto justo, metas mayores' },
  },
};

export default es;
