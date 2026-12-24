const en = {
  title: 'King’s Flight',
  names: ['The Open Door', 'Close the Net', 'Out by Night', 'Four Corners', 'The Great Hall', 'Long Siege', 'Hard Pressed', 'Iron Ring', 'Wide Country', 'Hold the Roads', 'Last Guard', 'The Norse Crown'],
  rules: ['Every piece slides any distance in a straight line, like a rook.', 'The king (gold) wins by reaching a corner. The attackers (red) win by catching him.', 'Catch a piece by trapping it between two of yours in a line. Corners and the empty throne count as yours.', 'On or beside his throne, the king must be closed in on all four sides.', 'Only the king may stop on a corner or on the throne.', 'Levels take turns: lead the king, then the siege. Finish before your moves run out; faster wins earn more stars.'],
  king: 'Escape', siege: 'Catch the king', foe: 'Rival is thinking…', left: (n: number) => `${n} moves left`, goalK: 'Take your gold king to a corner', goalS: 'Trap the gold king', cant: 'That piece can’t go there', won: (n: number) => `Done in ${n} moves.`, time: 'Out of moves.', caught: 'Your king was caught.', fled: 'The king got away.',
};
const es: typeof en = {
  title: 'King’s Flight',
  names: ['La puerta abierta', 'Cierra la red', 'Huida nocturna', 'Cuatro esquinas', 'El gran salón', 'Largo asedio', 'Bajo presión', 'Anillo de hierro', 'Campo abierto', 'Guarda los caminos', 'Última guardia', 'La corona nórdica'],
  rules: ['Todas las piezas se deslizan en línea recta, como una torre.', 'El rey (dorado) gana si llega a una esquina. Los atacantes (rojos) ganan si lo atrapan.', 'Captura una pieza dejándola entre dos tuyas en línea. Las esquinas y el trono vacío cuentan como tuyos.', 'En su trono o junto a él, hay que cerrar al rey por los cuatro lados.', 'Solo el rey puede parar en una esquina o en el trono.', 'Los niveles alternan: guía al rey y luego el asedio. Acaba antes de quedarte sin jugadas; cuanto más rápido, más estrellas.'],
  king: 'Escapa', siege: 'Atrapa al rey', foe: 'El rival piensa…', left: (n) => `Quedan ${n} jugadas`, goalK: 'Lleva tu rey dorado a una esquina', goalS: 'Encierra al rey dorado', cant: 'Esa pieza no llega ahí', won: (n) => `Logrado en ${n} jugadas.`, time: 'Sin jugadas.', caught: 'Atraparon a tu rey.', fled: 'El rey escapó.',
};
// Chinese
const zh: typeof en = {
  title: '国王突围',
  names: ['敞开的门', '收紧罗网', '趁夜出逃', '四个角落', '大厅', '长期围困', '步步紧逼', '铁环', '广阔原野', '守住道路', '最后的卫兵', '北欧王冠'],
  rules: ['每枚棋子都能沿直线滑动任意距离，和车一样。', '国王（金色）到达角落即获胜。进攻方（红色）抓住他即获胜。', '用你的两枚棋子在一条直线上夹住对方就能吃掉它。角落和空王座也算你的。', '国王在王座上或紧挨王座时，必须四面都被围住。', '只有国王可以停在角落或王座上。', '各关轮流：先带国王，再当围攻方。要在步数用完前完成，赢得越快星越多。'],
  king: '突围', siege: '抓住国王', foe: '对手思考中…', left: (n) => `剩 ${n} 步`, goalK: '把金色国王带到角落', goalS: '困住金色国王', cant: '那枚棋子去不了那里', won: (n) => `用 ${n} 步完成。`, time: '步数用完了。', caught: '你的国王被抓住了。', fled: '国王逃走了。',
};

export const STRINGS = { en, es, zh };
