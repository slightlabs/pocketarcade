const en = {
  title: 'CLOUDCHAMBER',
  tagline: 'Find the hidden crystals with rays of light.',
  tips: {
    0: 'Two crystals hide in the fog. Tap the edge to send in a ray. Straight at a crystal, it is swallowed. Passing next to one, it turns away. Mark where the crystals must be, then press Check.',
    2: 'A crystal at the very edge sends back rays from the ports beside it. A ray between two crystals comes straight back too.',
    9: 'A bigger box, and fewer rays for its size. Choose each one to learn the most.',
  } as Record<number, string>,
  legend: '● swallowed   ↩ came back   A–A in and out',
  rays: (n: number) => `Rays: ${n}`,
  marks: (n: number, of: number) => `💎 ${n}/${of}`,
  check: 'Check ✓',
  count: (n: number) => `Mark exactly ${n} crystals`,
  none: 'No rays left: use what you know',
  no: 'The rays say otherwise',
  left: (n: number) => (n === 1 ? '1 check left' : `${n} checks left`),
  why: 'Your crystals explain every ray.',
  lost: 'The crystals are shown above.',
};
const es: typeof en = {
  title: 'CLOUDCHAMBER',
  tagline: 'Encuentra los cristales ocultos con rayos de luz.',
  tips: {
    0: 'Hay dos cristales en la niebla. Toca el borde para lanzar un rayo. Si choca de frente con un cristal, se lo traga. Si pasa al lado, se desvía. Marca dónde deben estar y pulsa Comprobar.',
    2: 'Un cristal en el borde devuelve los rayos de las entradas vecinas. Un rayo entre dos cristales también vuelve.',
    9: 'Una caja más grande y menos rayos. Elige los que más te enseñen.',
  },
  legend: '● tragado   ↩ volvió   A–A entra y sale',
  rays: (n) => `Rayos: ${n}`,
  marks: (n, of) => `💎 ${n}/${of}`,
  check: 'Comprobar ✓',
  count: (n) => `Marca exactamente ${n} cristales`,
  none: 'Sin rayos: usa lo que sabes',
  no: 'Los rayos dicen otra cosa',
  left: (n) => (n === 1 ? 'Queda 1 intento' : `Quedan ${n} intentos`),
  why: 'Tus cristales explican todos los rayos.',
  lost: 'Arriba están los cristales.',
};
// Chinese
const zh: typeof en = {
  title: '迷雾晶盒',
  tagline: '用光线找出隐藏的水晶。',
  tips: {
    0: '两颗水晶藏在雾里。点边缘射入光线。正对水晶的光会被吞掉，从旁边经过的会转弯。标出水晶的位置，再点“检查”。',
    2: '紧贴边缘的水晶会把旁边入口的光弹回来。从两颗水晶中间射入的光也会原路返回。',
    9: '盒子更大，光线相对更少。每一束都要选最有用的。',
  },
  legend: '● 被吞掉   ↩ 返回   A–A 一进一出',
  rays: (n) => `光线：${n}`,
  marks: (n, of) => `💎 ${n}/${of}`,
  check: '检查 ✓',
  count: (n) => `请正好标出 ${n} 颗水晶`,
  none: '光线用完了：靠已知的来推断',
  no: '与光线的结果不符',
  left: (n) => `还可检查 ${n} 次`,
  why: '你标的水晶解释了每一束光。',
  lost: '水晶的位置已显示在上面。',
};

export const STRINGS = { en, es, zh };
