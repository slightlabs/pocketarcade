const en = {
  title: 'Gridkeeper',
  names: ['Night Shift', 'First Turbines', 'The Lake', 'Solar Noon', 'Coal Trouble', 'No Coal', 'Full Mix', 'Heavy Industry', 'Gas Failure', 'All Green', 'Dry Dam', 'The Long Winter'],
  rules: ['Keep the lights on. Each turn is three hours: set your plants to match demand, then press Run.', 'The chart shows demand (white line) against what wind and sun will bring (filled). You must supply the gap.', 'Coal is cheap but changes by at most 20 a turn, so start it early. Gas reacts at once but costs a lot.', 'Hydro is free, but the lake refills slowly. Save it for the evening peak.', 'Power left over charges the battery, and the battery covers shortfalls, up to 40 a turn.', 'Every unit sold earns money; a shortfall costs a fine and counts as a blackout. Finish with enough money and few blackouts.'],
  head: (d: number, h: string) => `Day ${d} · ${h}`, money: (n: number, m: number) => `💰 ${n} / ${m}`, dark: (n: number, m: number) => `Blackouts ${n} / ${m}`, plants: { coal: 'Coal', gas: 'Gas', hydro: 'Hydro' }, lake: (n: number) => `lake ${n}`, each: (n: number) => `${n} per 10`, fault: 'Broken down', warn: (p: string, n: number) => `${p} will fail in ${n} turns`, store: (n: number, m: number) => `Battery ${n}/${m}`,
  need: 'Demand', have: 'Supply', even: 'In balance', spare: (n: number) => `${n} spare`, short: (n: number) => `${n} short!`, earn: (n: number) => `${n >= 0 ? '+' : ''}${n} money`, run: 'Run 3 hours', limit: 'It can’t change that fast', wind: 'wind', sun: 'sun', won: (n: number, d: number) => `Earned ${n}. Blackouts: ${d}.`, lost: 'Too many blackouts.', poor: (n: number) => `The lights stayed on, but you only made ${n}.`,
};
const es: typeof en = {
  title: 'Gridkeeper',
  names: ['Turno de noche', 'Primeros molinos', 'El embalse', 'Mediodía solar', 'Falla el carbón', 'Sin carbón', 'Mezcla completa', 'Gran industria', 'Sin gas', 'Todo verde', 'Presa seca', 'El largo invierno'],
  rules: ['Mantén las luces encendidas. Cada turno son tres horas: ajusta las centrales a la demanda y pulsa Generar.', 'La gráfica muestra la demanda (línea blanca) y lo que traerán el viento y el sol (relleno). Tú cubres la diferencia.', 'El carbón es barato pero cambia como mucho 20 por turno: arráncalo pronto. El gas responde al instante, pero es caro.', 'La hidráulica es gratis, pero el embalse se llena despacio. Guárdala para el pico de la tarde.', 'La energía sobrante carga la batería, y la batería cubre los huecos, hasta 40 por turno.', 'Cada unidad vendida da dinero; un hueco trae multa y cuenta como apagón. Acaba con dinero suficiente y pocos apagones.'],
  head: (d, h) => `Día ${d} · ${h}`, money: (n, m) => `💰 ${n} / ${m}`, dark: (n, m) => `Apagones ${n} / ${m}`, plants: { coal: 'Carbón', gas: 'Gas', hydro: 'Hidráulica' }, lake: (n) => `agua ${n}`, each: (n) => `${n} por 10`, fault: 'Averiada', warn: (p, n) => `${p}: avería en ${n} turnos`, store: (n, m) => `Batería ${n}/${m}`,
  need: 'Demanda', have: 'Oferta', even: 'En equilibrio', spare: (n) => `Sobran ${n}`, short: (n) => `¡Faltan ${n}!`, earn: (n) => `${n >= 0 ? '+' : ''}${n} dinero`, run: 'Generar 3 horas', limit: 'No puede cambiar tan rápido', wind: 'viento', sun: 'sol', won: (n, d) => `Ganaste ${n}. Apagones: ${d}.`, lost: 'Demasiados apagones.', poor: (n) => `Hubo luz, pero solo ganaste ${n}.`,
};
// Chinese
const zh: typeof en = {
  title: '电网守护者',
  names: ['夜班', '第一批风机', '湖水', '正午骄阳', '煤电难题', '没有煤', '全面组合', '重工业', '燃气故障', '全绿电力', '干涸水坝', '漫长冬天'],
  rules: ['别让灯灭。每回合三小时：调好电厂以满足需求，再点“运行”。', '图表显示需求（白线）与风电、光伏将带来的电量（填充部分）。缺口由你来补。', '煤电便宜，但每回合最多变化 20，要提早启动。燃气反应迅速但很贵。', '水电免费，但湖水回升很慢。留给晚高峰用。', '多余的电给电池充电，电池也能补缺口，每回合最多 40。', '卖出的每份电都赚钱；供不应求要罚款并算一次停电。结束时要钱够多、停电够少。'],
  head: (d, h) => `第 ${d} 天 · ${h}`, money: (n, m) => `💰 ${n} / ${m}`, dark: (n, m) => `停电 ${n} / ${m}`, plants: { coal: '煤电', gas: '燃气', hydro: '水电' }, lake: (n) => `湖水 ${n}`, each: (n) => `每 10 份 ${n}`, fault: '故障', warn: (p, n) => `${p}将在 ${n} 回合后故障`, store: (n, m) => `电池 ${n}/${m}`,
  need: '需求', have: '供应', even: '供需平衡', spare: (n) => `富余 ${n}`, short: (n) => `缺 ${n}！`, earn: (n) => `收入 ${n >= 0 ? '+' : ''}${n}`, run: '运行 3 小时', limit: '变化没法这么快', wind: '风', sun: '光', won: (n, d) => `赚了 ${n}。停电：${d} 次。`, lost: '停电次数太多。', poor: (n) => `灯一直亮着，但你只赚了 ${n}。`,
};

export const STRINGS = { en, es, zh };
