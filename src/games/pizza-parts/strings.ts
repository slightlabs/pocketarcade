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
// Chinese
const zh: typeof en = {
  title: '披萨分一分',
  tagline: '一片一片，拼出分数。',
  tips: {
    0: '下面的数字表示平均切成几片，上面的数字表示要铺几片。点披萨片加料，再点“上菜”。',
    5: '现在披萨也由你来切。看下面的数字，选切成几片。',
    10: '这张披萨切的片数比订单上的多。8 片的一半是 4 片！',
    16: '一张披萨两种配料。选一种配料，再点它的那几片。',
    22: '把两部分加起来，再全部铺上。',
    23: '仔细读：拿走一些后还剩多少？',
  },
  cut: '切成几片？',
  serve: '上菜！',
  eaten: '铺满，除了',
  got: (n, d) => `这是 ${d} 片中的 ${n} 片`,
  cannot: (d) => `切成 ${d} 片不行，换个切法。`,
};

export const STRINGS = { en, es, zh };
