const en = {
  title: 'BUN BAKERY',
  tagline: 'Ones, tens and hundreds of fresh buns.',
  tips: {
    0: 'A tray holds 10 buns. Put the number of buns on the order into the box, using trays and single buns. Tap a picture to add it. Tap it in the box to put it back.',
    4: 'A crate holds 100 buns: that’s ten trays! Watch for places with none.',
    9: 'Two orders to add together. If there are ten loose buns, pack them into a tray.',
    15: 'Now take the order from the shelf. Not enough loose buns? Open a tray to get ten more.',
    21: 'Bigger orders, with crates as well.',
    26: 'Take big orders from the shelf. Open a crate to get ten trays.',
  } as Record<number, string>,
  ask: { make: 'Please pack', add: 'Please pack both', take: 'Please take' },
  shelf: 'Shelf',
  open: 'Open',
  pack: 'Pack 10',
  serve: 'Serve!',
  more: 'That’s not enough buns',
  less: 'That’s too many buns',
  neat: 'Pack the tens to make it neat',
};
const es: typeof en = {
  title: 'BUN BAKERY',
  tagline: 'Unidades, decenas y centenas de panes.',
  tips: {
    0: 'Una bandeja lleva 10 panes. Pon en la caja los panes del pedido con bandejas y panes sueltos. Toca un dibujo para añadirlo. Tócalo en la caja para quitarlo.',
    4: 'Un cajón lleva 100 panes: ¡diez bandejas! Ojo con los ceros.',
    9: 'Suma dos pedidos. Si hay diez panes sueltos, júntalos en una bandeja.',
    15: 'Ahora saca el pedido del estante. ¿Faltan panes sueltos? Abre una bandeja y tendrás diez más.',
    21: 'Pedidos más grandes, también con cajones.',
    26: 'Saca pedidos grandes del estante. Abre un cajón y tendrás diez bandejas.',
  },
  ask: { make: 'Prepara', add: 'Prepara los dos', take: 'Saca' },
  shelf: 'Estante',
  open: 'Abrir',
  pack: 'Juntar 10',
  serve: '¡Servir!',
  more: 'Faltan panes',
  less: 'Sobran panes',
  neat: 'Junta de diez en diez',
};
// Chinese
const zh: typeof en = {
  title: '面包房',
  tagline: '新鲜面包，一个、十个、一百个。',
  tips: {
    0: '一盘有 10 个面包。用整盘和单个，把订单上的数量装进盒子。点图片添加，点盒子里的可以放回。',
    4: '一箱有 100 个面包，就是十盘！注意哪一位是零。',
    9: '两张订单要加在一起。如果有十个散的面包，就装成一盘。',
    15: '现在从架子上取走订单的数量。散面包不够？拆一盘就多十个。',
    21: '订单更大了，还有整箱的。',
    26: '从架子上取走大订单。拆一箱得到十盘。',
  },
  ask: { make: '请装好', add: '请把两份都装好', take: '请取走' },
  shelf: '架子',
  open: '拆开',
  pack: '装 10 个',
  serve: '上菜！',
  more: '面包还不够',
  less: '面包太多了',
  neat: '把满十个的装成盘会更整齐',
};

export const STRINGS = { en, es, zh };
