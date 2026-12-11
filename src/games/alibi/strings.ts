import type { Clue, Ent } from './logic';

export const WHO = ['👵', '🧔', '👩‍🦰', '🤵', '👱‍♀️'];
export const ICONS = [WHO, ['📚', '🍳', '🌷', '🎹', '🛁'], ['🕐', '🕑', '🕒', '🕓', '🕔'], ['🔑', '☂️', '🎩', '🧤', '🕯️']];
const NAMES = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eve'];
const ic = (e: Ent) => ICONS[e.c]![e.v]!;

const ROOMS = ['library', 'kitchen', 'garden', 'music room', 'bathroom'];
const THINGS = ['key', 'umbrella', 'hat', 'gloves', 'candle'];
/** Someone, told by what is known of them. */
const who = (e: Ent): string => (e.c === 0 ? NAMES[e.v]! : e.c === 1 ? `whoever was in the ${ROOMS[e.v]} ${ic(e)}` : e.c === 2 ? `whoever came at ${e.v + 1} ${ic(e)}` : `whoever had the ${THINGS[e.v]} ${ic(e)}`);
/** The tail of a clue: "was in the library". */
const did = (e: Ent, yes: boolean): string =>
  e.c === 0 ? `${yes ? 'was' : 'was not'} ${NAMES[e.v]}` : e.c === 1 ? `${yes ? 'was' : 'was not'} in the ${ROOMS[e.v]} ${ic(e)}` : e.c === 2 ? `${yes ? 'came' : 'did not come'} at ${e.v + 1} ${ic(e)}` : `${yes ? 'had' : 'did not have'} the ${THINGS[e.v]} ${ic(e)}`;
const bit = (e: Ent): string => (e.c === 0 ? NAMES[e.v]! : e.c === 1 ? `the ${ROOMS[e.v]} ${ic(e)}` : e.c === 2 ? `${e.v + 1} ${ic(e)}` : `the ${THINGS[e.v]} ${ic(e)}`);
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const say = (q: Clue): string => {
  const a = who(q.a);
  const s = q.t === 'is' || q.t === 'not' ? `${a} ${did(q.b, q.t === 'is')}` : q.t === 'or' ? `${a} ${did(q.b, true)} or ${bit(q.c)}` : q.t === 'before' ? `${a} came earlier than ${who(q.b)}` : `${a} came one hour before ${who(q.b)}`;
  return `${cap(s)}.`;
};

const CUARTOS = ['en la biblioteca', 'en la cocina', 'en el jardín', 'en la sala de música', 'en el baño'];
const COSAS = ['la llave', 'el paraguas', 'el sombrero', 'los guantes', 'la vela'];
const hora = (v: number) => (v === 0 ? 'a la 1' : `a las ${v + 1}`);
const quien = (e: Ent): string => (e.c === 0 ? NAMES[e.v]! : e.c === 1 ? `quien estuvo ${CUARTOS[e.v]} ${ic(e)}` : e.c === 2 ? `quien llegó ${hora(e.v)} ${ic(e)}` : `quien llevaba ${COSAS[e.v]} ${ic(e)}`);
const hizo = (e: Ent, yes: boolean): string => `${yes ? '' : 'no '}${e.c === 0 ? `era ${NAMES[e.v]}` : e.c === 1 ? `estuvo ${CUARTOS[e.v]} ${ic(e)}` : e.c === 2 ? `llegó ${hora(e.v)} ${ic(e)}` : `llevaba ${COSAS[e.v]} ${ic(e)}`}`;
const trozo = (e: Ent): string => (e.c === 0 ? NAMES[e.v]! : e.c === 1 ? `${CUARTOS[e.v]} ${ic(e)}` : e.c === 2 ? `${hora(e.v)} ${ic(e)}` : `${COSAS[e.v]} ${ic(e)}`);
const di = (q: Clue): string => {
  const a = quien(q.a);
  const s = q.t === 'is' || q.t === 'not' ? `${a} ${hizo(q.b, q.t === 'is')}` : q.t === 'or' ? `${a} ${hizo(q.b, true)} o ${trozo(q.c)}` : q.t === 'before' ? `${a} llegó antes que ${quien(q.b)}` : `${a} llegó una hora antes que ${quien(q.b)}`;
  return `${cap(s)}.`;
};

const en = {
  title: 'ALIBI',
  tagline: 'Who was where, and when? Name the thief.',
  tips: {
    0: 'Each suspect was in a different room at a different hour. Use the clues to fill the table: tap a square, then what goes there. Tap the thief’s face, then Accuse. Tap a clue to cross it off.',
    3: 'Each suspect also had one thing with them, all different.',
    7: 'Four suspects. Notes mode lets you jot several ideas in one square.',
    18: 'Fewer straight answers now: look for what can’t be.',
    24: 'Five suspects, every clue needed.',
  } as Record<number, string>,
  names: NAMES,
  crime: (e: Ent): string => `💎 The thief ${did(e, true)}.`,
  say,
  accuse: 'Accuse!',
  notes: '✎ Notes',
  fill: 'Fill in the whole table first',
  point: 'Tap the face of the thief first',
  no: 'Something in that doesn’t fit',
  left: (n: number) => (n === 1 ? '1 try left' : `${n} tries left`),
  why: (n: string) => `${n} did it. Case closed!`,
  lost: (n: string) => `It was ${n}, and the true story is above.`,
};
const es: typeof en = {
  title: 'ALIBI',
  tagline: '¿Quién estaba dónde y cuándo? Acusa al ladrón.',
  tips: {
    0: 'Cada sospechoso estuvo en un cuarto distinto a una hora distinta. Llena la tabla con las pistas: toca una casilla y luego lo que va ahí. Toca la cara del ladrón y acusa. Toca una pista para tacharla.',
    3: 'Cada sospechoso llevaba además una cosa distinta.',
    7: 'Cuatro sospechosos. Con Notas puedes apuntar varias ideas en una casilla.',
    18: 'Menos respuestas directas: busca lo que no puede ser.',
    24: 'Cinco sospechosos y hacen falta todas las pistas.',
  },
  names: NAMES,
  crime: (e) => `💎 El ladrón ${hizo(e, true)}.`,
  say: di,
  accuse: '¡Acusar!',
  notes: '✎ Notas',
  fill: 'Primero llena toda la tabla',
  point: 'Primero toca la cara del ladrón',
  no: 'Algo de eso no encaja',
  left: (n) => (n === 1 ? 'Queda 1 intento' : `Quedan ${n} intentos`),
  why: (n) => `Fue ${n}. ¡Caso cerrado!`,
  lost: (n) => `Fue ${n}; arriba está la verdad.`,
};
export const STRINGS = { en, es };
