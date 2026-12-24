const en = {
  title: 'SWITCHBACK',
  tagline: 'The rule keeps changing. Keep up.',
  tips: {
    0: 'Send each wagon to the sign it matches: by colour, or by cargo? You are not told which. The signal shows if you were right. After a few in a row the rule changes, without a word.',
    6: 'Three possible rules now: colour, cargo, or how many.',
    10: 'You can’t count on when the rule will change any more.',
    17: 'Four tracks and four possible rules: the flag counts too.',
  } as Record<number, string>,
  rules: (n: number) => ['colour', 'cargo', 'number', 'flag'].slice(0, n).join(' · '),
  wrong: (n: number, of: number) => `Wrong: ${n} (3★ up to ${of})`,
  ask: 'Which track?',
  yes: 'Right track!',
  no: 'Wrong track',
  told: ['Right now: colour', 'Right now: cargo', 'Right now: number', 'Right now: flag'],
  why: (wrong: number, fair: number) => (wrong <= fair ? `Only ${wrong} wrong: quick to change your mind.` : `${wrong} wrong. A quick switcher needs at most ${fair}.`),
  lost: 'Too many went the wrong way.',
};
const es: typeof en = {
  title: 'SWITCHBACK',
  tagline: 'La regla cambia. No te despistes.',
  tips: {
    0: 'Manda cada vagón a la señal con la que coincide: ¿por color o por carga? Nadie te lo dice. La luz muestra si acertaste. Tras varios aciertos seguidos, la regla cambia sin avisar.',
    6: 'Ahora hay tres reglas posibles: color, carga o cantidad.',
    10: 'Ya no puedes saber cuándo cambiará la regla.',
    17: 'Cuatro vías y cuatro reglas: también cuenta la bandera.',
  },
  rules: (n) => ['color', 'carga', 'cantidad', 'bandera'].slice(0, n).join(' · '),
  wrong: (n, of) => `Fallos: ${n} (3★ hasta ${of})`,
  ask: '¿Qué vía?',
  yes: '¡Bien!',
  no: 'Vía equivocada',
  told: ['Ahora: color', 'Ahora: carga', 'Ahora: cantidad', 'Ahora: bandera'],
  why: (wrong, fair) => (wrong <= fair ? `Solo ${wrong} fallos: cambias rápido de idea.` : `${wrong} fallos. Con rapidez bastan ${fair}.`),
  lost: 'Demasiados vagones por la vía equivocada.',
};
// Chinese
const zh: typeof en = {
  title: '轨道换规则',
  tagline: '规则一直在变，跟上它。',
  tips: {
    0: '把每节车厢送到匹配的标牌：看颜色，还是看货物？不会告诉你。信号灯会显示对错。连对几次后，规则会悄悄改变。',
    6: '现在有三种可能的规则：颜色、货物或数量。',
    10: '规则什么时候变，再也说不准了。',
    17: '四条轨道，四种规则：旗子也算。',
  },
  rules: (n) => ['颜色', '货物', '数量', '旗子'].slice(0, n).join(' · '),
  wrong: (n, of) => `错误：${n}（${of} 次内得 3★）`,
  ask: '走哪条轨道？',
  yes: '走对了！',
  no: '走错了',
  told: ['现在看：颜色', '现在看：货物', '现在看：数量', '现在看：旗子'],
  why: (wrong, fair) => (wrong <= fair ? `只错 ${wrong} 次：转换得真快。` : `错了 ${wrong} 次。反应快的人最多错 ${fair} 次。`),
  lost: '走错方向的太多了。',
};

export const STRINGS = { en, es, zh };
