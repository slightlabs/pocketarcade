const en = {
  title: 'Shadow Network',
  names: ['First Contact', 'Whispers', 'The Inspector', 'Two Doors', 'Cold Street', 'House of Mirrors', 'Daily Patrol', 'Three Keys', 'No Second Chance', 'City of Eyes', 'Deep Cover', 'The Last Courier'],
  rules: ['Recruit a chain of people from your safe house to everyone marked with a star, before the days run out.', 'Some people are informers. The number on each of your agents says how many informers stand next to them.', 'Recruiting an informer raises the alarm. Too many alarms and the network falls.', 'Not sure? A check costs 2 and tells you for certain. Tap a person twice to put your own mark on them.', 'Bankers bring 2 more coins each day while they’re linked to the safe house.', 'The inspector hunts your nearest agent; the red line shows the next step. A caught agent is lost until you recruit them again. A decoy draws the inspector away for 3 days.'],
  head: (a: number, b: number) => `Day ${a} of ${b}`, cash: (n: number, i: number) => `💰 ${n} (+${i})`, alarms: (n: number, m: number) => `Alarms ${n} / ${m}`, stars: (n: number, m: number) => `★ ${n} / ${m}`, recruit: (n: number) => `Recruit · ${n}`, join: 'Recruit', check: 'Check · 2', decoy: 'Decoy · 2', next: 'Next day',
  who: { mine: (n: number) => `Your agent: ${n} informers nearby`, trap: 'An informer. Stay away!', safe: 'Checked: you can trust them', target: 'You need this person', banker: 'A banker: +2 coins a day', plain: 'A stranger. Friend or informer?', home: 'Your safe house' }, cut: 'Not linked to your network yet', poor: 'Not enough coins', here: 'The inspector is watching them', trap: 'It was an informer!', caught: 'The inspector caught an agent!', pick: 'Tap a person',
  won: (n: number) => `The network was complete on day ${n}.`, alarm: 'Too many alarms. The network fell.', late: 'You ran out of days.',
};
const es: typeof en = {
  title: 'Shadow Network',
  names: ['Primer contacto', 'Susurros', 'El inspector', 'Dos puertas', 'Calle fría', 'Casa de espejos', 'Ronda diaria', 'Tres llaves', 'Sin otra oportunidad', 'Ciudad de ojos', 'Infiltrados', 'El último correo'],
  rules: ['Recluta una cadena de personas desde tu refugio hasta todas las que llevan estrella, antes de que se acaben los días.', 'Algunas son soplonas. El número de cada agente dice cuántos soplones tiene al lado.', 'Reclutar a un soplón da la alarma. Con demasiadas alarmas, la red cae.', '¿Dudas? Investigar cuesta 2 y te lo dice seguro. Toca dos veces a alguien para ponerle tu propia marca.', 'Los banqueros traen 2 monedas más al día mientras estén unidos al refugio.', 'El inspector persigue a tu agente más cercano; la línea roja muestra su próximo paso. Un agente atrapado se pierde hasta que lo reclutes de nuevo. Un señuelo lo aleja 3 días.'],
  head: (a, b) => `Día ${a} de ${b}`, cash: (n, i) => `💰 ${n} (+${i})`, alarms: (n, m) => `Alarmas ${n} / ${m}`, stars: (n, m) => `★ ${n} / ${m}`, recruit: (n) => `Reclutar · ${n}`, join: 'Reclutar', check: 'Investigar · 2', decoy: 'Señuelo · 2', next: 'Siguiente día',
  who: { mine: (n) => `Tu agente: ${n} soplones al lado`, trap: 'Es un soplón. ¡No te acerques!', safe: 'Investigado: es de fiar', target: 'Necesitas a esta persona', banker: 'Banquero: +2 monedas al día', plain: 'Alguien desconocido. ¿Será un soplón?', home: 'Tu refugio' }, cut: 'Aún no está unido a tu red', poor: 'No hay monedas suficientes', here: 'El inspector lo vigila', trap: '¡Era un soplón!', caught: '¡El inspector atrapó a un agente!', pick: 'Toca a una persona',
  won: (n) => `La red quedó completa el día ${n}.`, alarm: 'Demasiadas alarmas. La red cayó.', late: 'Se acabaron los días.',
};
// Chinese
const zh: typeof en = {
  title: '暗影网络',
  names: ['首次接触', '低语', '探长', '两扇门', '冷街', '镜之屋', '每日巡逻', '三把钥匙', '没有第二次', '遍布眼线', '深度潜伏', '最后的信使'],
  rules: ['在天数用完前，从安全屋招募一条人链，连到每个标星的人。', '有些人是告密者。你每名特工身上的数字表示相邻的告密者数量。', '招募告密者会触发警报。警报太多，网络就会瓦解。', '不确定？花 2 金调查就能确知。对一个人点两次可以做自己的记号。', '银行家只要与安全屋相连，每天多带来 2 金。', '探长追捕最近的特工；红线显示他的下一步。被抓的特工要重新招募才能回来。诱饵能把探长引开 3 天。'],
  head: (a, b) => `第 ${a}/${b} 天`, cash: (n, i) => `💰 ${n}（+${i}）`, alarms: (n, m) => `警报 ${n} / ${m}`, stars: (n, m) => `★ ${n} / ${m}`, recruit: (n) => `招募 · ${n}`, join: '招募', check: '调查 · 2', decoy: '诱饵 · 2', next: '下一天',
  who: { mine: (n) => `你的特工：附近有 ${n} 名告密者`, trap: '是告密者，离远点！', safe: '已调查：可以信任', target: '你需要这个人', banker: '银行家：每天 +2 金', plain: '陌生人，是友是敌？', home: '你的安全屋' }, cut: '还没有连上你的网络', poor: '金币不足', here: '探长正盯着他们', trap: '那是告密者！', caught: '探长抓住了一名特工！', pick: '点一个人',
  won: (n) => `第 ${n} 天网络建成。`, alarm: '警报太多，网络瓦解了。', late: '天数用完了。',
};

export const STRINGS = { en, es, zh };
