const en = {
  title: 'PIZZA PARTS',
  tagline: 'Slice by slice, make the fraction.',
  tips: {
    0: 'The bottom number says how many equal slices. The top number says how many to cover. Tap slices to add the topping, then Serve.',
    5: 'Now you cut the pizza too. Look at the bottom number, then pick how many slices.',
    10: 'This pizza is cut into more slices than the order says. One half of 8 slices is 4 slices!',
    16: 'Two toppings on one pizza. Pick a topping, then tap its slices.',
    22: 'Add the two parts together, then cover them all.',
    23: 'Read carefully: how much is left after some is taken away?',
  } as Record<number, string>,
  cut: 'How many slices?',
  serve: 'Serve!',
  eaten: 'cover all but',
  got: (n: number, d: number) => `That’s ${n} of ${d} slices`,
  cannot: (d: number) => `${d} slices won’t work. Try another cut.`,
};
const es: typeof en = {
  title: 'PIZZA PARTS',
  tagline: 'Porción a porción, haz la fracción.',
  tips: {
    0: 'El número de abajo dice en cuántas porciones iguales se corta. El de arriba, cuántas cubrir. Toca porciones para ponerles el ingrediente y sirve.',
    5: 'Ahora también cortas tú. Mira el número de abajo y elige cuántas porciones.',
    10: 'Esta pizza tiene más porciones que el pedido. ¡La mitad de 8 porciones son 4!',
    16: 'Dos ingredientes en una pizza. Elige uno y toca sus porciones.',
    22: 'Suma las dos partes y cúbrelas todas.',
    23: 'Lee bien: ¿cuánto queda al quitar una parte?',
  },
  cut: '¿Cuántas porciones?',
  serve: '¡Servir!',
  eaten: 'cubre todo menos',
  got: (n, d) => `Eso son ${n} de ${d} porciones`,
  cannot: (d) => `Con ${d} porciones no sale. Prueba otro corte.`,
};
export const STRINGS = { en, es };
