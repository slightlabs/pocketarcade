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
export const STRINGS = { en, es };
