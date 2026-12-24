const en = {
  title: 'Gavel',
  names: ['Village Hall', 'Estate Sale', 'Rival Dealers', 'The Superfan', 'Busy Room', 'The Spoiler', 'Sealed Envelopes', 'Old Masters', 'Thin Purses', 'Silent Auction', 'Grand Gallery', 'Sale of the Century'],
  rules: ['Finish richer than every rival: money left, plus what your collection is worth.', 'Sets grow in value: one of a kind is worth 6, two 15, three 28, four 45, five 64. Fine lots carry a bonus.', 'Open lots: bid or pass when it’s your turn. Once you pass, you’re out of that lot.', 'Sealed lots: everyone writes one bid. The highest wins and pays it.', 'Your screen shows what a lot adds today. Paying less than that is profit; paying more only makes sense if you’ll finish the set.', 'Rivals differ. Keen ones jump, fans overpay for their favourite, and spoilers push up whatever you collect.'],
  head: (n: number, m: number) => `Lot ${n} of ${m}`, kinds: ['Clock', 'Vase', 'Painting', 'Ring', 'Book'], you: 'You', style: { calm: 'Calm', keen: 'Keen', spoiler: 'Spoiler', fan: 'Fan' },
  adds: (n: number) => `Adds ${n} for you`, fine: (n: number) => `Fine work +${n}`, sealed: 'Sealed bids', open: 'Open bidding', later: 'Still to come', bid: (n: number) => `Bid ${n}`, pass: 'Pass', seal: (n: number) => `Seal ${n}`, next: 'Next lot', none: 'No bids yet', high: (who: string, n: number) => `${who}: ${n}`, sold: (who: string, n: number) => `Sold to ${who === 'You' ? 'you' : who} for ${n}`, unsold: 'Nobody wanted it', out: 'out', wait: 'Rivals are thinking…', worth: (n: number) => `Worth ${n}`, won: (n: number) => `You finished ${n} ahead.`, lost: (n: number) => (n ? `A rival finished ${n} ahead.` : 'A tie isn’t enough.'),
};
const es: typeof en = {
  title: 'Gavel',
  names: ['Salón del pueblo', 'Venta de herencia', 'Anticuarios rivales', 'El gran fan', 'Sala llena', 'El aguafiestas', 'Sobres cerrados', 'Grandes maestros', 'Bolsas flacas', 'Subasta silenciosa', 'Gran galería', 'La venta del siglo'],
  rules: ['Acaba más rico que todos los rivales: el dinero que te quede más el valor de tu colección.', 'Las series suben de valor: una pieza vale 6, dos 15, tres 28, cuatro 45, cinco 64. Las piezas finas llevan un extra.', 'Lotes abiertos: puja o pasa en tu turno. Si pasas, quedas fuera de ese lote.', 'Lotes sellados: cada uno escribe una sola puja. La más alta gana y se paga.', 'La pantalla dice cuánto te suma hoy el lote. Pagar menos es ganancia; pagar más solo conviene si completarás la serie.', 'No todos son iguales: los ansiosos saltan, los fans pagan de más por su favorita y los aguafiestas encarecen lo que coleccionas.'],
  head: (n, m) => `Lote ${n} de ${m}`, kinds: ['Reloj', 'Jarrón', 'Cuadro', 'Anillo', 'Libro'], you: 'Tú', style: { calm: 'Sereno', keen: 'Ansioso', spoiler: 'Aguafiestas', fan: 'Fan' },
  adds: (n) => `Te suma ${n}`, fine: (n) => `Pieza fina +${n}`, sealed: 'Pujas selladas', open: 'Puja abierta', later: 'Quedan por salir', bid: (n) => `Pujar ${n}`, pass: 'Pasar', seal: (n) => `Sellar ${n}`, next: 'Siguiente lote', none: 'Sin pujas aún', high: (who, n) => `${who}: ${n}`, sold: (who, n) => `Vendido a ${who === 'Tú' ? 'ti' : who} por ${n}`, unsold: 'Nadie lo quiso', out: 'fuera', wait: 'Los rivales piensan…', worth: (n) => `Vale ${n}`, won: (n) => `Acabaste ${n} por delante.`, lost: (n) => (n ? `Un rival acabó ${n} por delante.` : 'Un empate no basta.'),
};
// Chinese
const zh: typeof en = {
  title: '一锤定音',
  names: ['村民会堂', '遗产拍卖', '同行对手', '超级粉丝', '热闹的大厅', '搅局者', '密封信封', '古典大师', '囊中羞涩', '无声拍卖', '大画廊', '世纪拍卖'],
  rules: ['最后要比所有对手都富有：剩下的钱加上收藏的价值。', '成套越多越值钱：同类一件值 6，两件 15，三件 28，四件 45，五件 64。精品另有加成。', '公开拍品：轮到你时加价或放弃。一旦放弃，就退出这件拍品。', '密封拍品：每人写一个出价。最高者赢得并按价付款。', '屏幕显示一件拍品今天能带来多少价值。付得比它少就是赚；付得更多只有在你能凑齐套组时才划算。', '对手各不相同：急性子会跳价，粉丝会为最爱多付钱，搅局者会抬高你在收集的东西。'],
  head: (n, m) => `第 ${n}/${m} 件`, kinds: ['钟', '花瓶', '画', '戒指', '书'], you: '你', style: { calm: '沉稳', keen: '急性子', spoiler: '搅局者', fan: '粉丝' },
  adds: (n) => `为你增值 ${n}`, fine: (n) => `精品 +${n}`, sealed: '密封出价', open: '公开竞价', later: '接下来', bid: (n) => `出价 ${n}`, pass: '放弃', seal: (n) => `密封 ${n}`, next: '下一件', none: '还没有人出价', high: (who, n) => `${who}：${n}`, sold: (who, n) => `${who}以 ${n} 成交`, unsold: '无人问津', out: '退出', wait: '对手思考中…', worth: (n) => `价值 ${n}`, won: (n) => `你领先 ${n} 获胜。`, lost: (n) => (n ? `对手领先你 ${n}。` : '打平还不够。'),
};

export const STRINGS = { en, es, zh };
