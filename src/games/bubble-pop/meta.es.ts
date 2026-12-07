import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Apunta, rebota y junta tres burbujas iguales para explotarlas. Suelta racimos enteros para ganar muchos puntos.',
  controls: { touch: 'Arrastra para apuntar y suelta para disparar. Toca tu burbuja para cambiarla', keyboard: '← → apuntan, Espacio dispara, ↓ cambia' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '4 colores, el techo baja despacio' },
    normal: { hint: '5 colores' },
    hard: { hint: '6 colores, el techo baja rápido' },
  },
};

export default es;
