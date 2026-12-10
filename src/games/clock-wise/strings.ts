import { addMinutes, digital, type Time } from './logic';

const EN_HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const EN_FIVES: Record<number, string> = { 5: 'five', 10: 'ten', 20: 'twenty', 25: 'twenty-five' };
const enHour = (h: number) => EN_HOURS[h % 12 === 0 ? 12 : h % 12]!;
const enMins = (m: number) => EN_FIVES[m] ?? `${m} minute${m === 1 ? '' : 's'}`;

/** "quarter to four", "twenty past three", "7 minutes past one" */
function enWords(t: Time): string {
  const next = addMinutes({ h: t.h, m: 0 }, 60).h;
  if (t.m === 0) return `${enHour(t.h)} o’clock`;
  if (t.m === 15) return `quarter past ${enHour(t.h)}`;
  if (t.m === 30) return `half past ${enHour(t.h)}`;
  if (t.m === 45) return `quarter to ${enHour(next)}`;
  return t.m < 30 ? `${enMins(t.m)} past ${enHour(t.h)}` : `${enMins(60 - t.m)} to ${enHour(next)}`;
}

const ES_HOURS = ['doce', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const ES_FIVES: Record<number, string> = { 5: 'cinco', 10: 'diez', 20: 'veinte', 25: 'veinticinco' };
const esHour = (h: number) => `${h % 12 === 1 ? 'la' : 'las'} ${ES_HOURS[h % 12 === 0 ? 12 : h % 12]}`;
const esMins = (m: number) => ES_FIVES[m] ?? String(m);
/** "Es la" for one o'clock, "Son las" otherwise. */
const esIs = (h: number) => (h % 12 === 1 ? 'Es la' : 'Son las');

/** "las cuatro menos cuarto", "las tres y veinte" */
function esWords(t: Time): string {
  const next = addMinutes({ h: t.h, m: 0 }, 60).h;
  if (t.m === 0) return `${esHour(t.h)} en punto`;
  if (t.m === 15) return `${esHour(t.h)} y cuarto`;
  if (t.m === 30) return `${esHour(t.h)} y media`;
  if (t.m === 45) return `${esHour(next)} menos cuarto`;
  return t.m < 30 ? `${esHour(t.h)} y ${esMins(t.m)}` : `${esHour(next)} menos ${esMins(60 - t.m)}`;
}

/** How to get from `start` to `start + add`, going via the next o'clock if the hour changes. */
function steps(start: Time, add: number) {
  const toHour = (60 - start.m) % 60 || 60;
  const ans = addMinutes(start, add);
  return { toHour, ans, crosses: add >= toHour, rest: add - toHour, hour: addMinutes(start, toHour) };
}

const en = {
  words: enWords,
  whatTime: 'What time is it?',
  elapsed: (start: Time, add: number) => `It’s ${digital(start)}. What time will it be in ${add} minutes?`,
  /** Why the clock shows `t`. */
  explainRead: (t: Time) =>
    t.m === 0
      ? `The long hand points straight up at 12, and the short hand at ${t.h}: ${digital(t)}, ${enWords(t)}.`
      : `Short hand: past the ${t.h}. Long hand: ${t.m} minutes${t.m % 5 === 0 ? ` (at the ${t.m / 5})` : ''}. So ${digital(t)}, ${enWords(t)}.`,
  explainElapsed: (start: Time, add: number) => {
    const s = steps(start, add);
    if (!s.crosses) return `${start.m} + ${add} = ${start.m + add} minutes, still in the same hour: ${digital(s.ans)}.`;
    return s.rest === 0
      ? `${s.toHour} minutes takes ${digital(start)} to ${digital(s.hour)}.`
      : `${s.toHour} minutes takes ${digital(start)} to ${digital(s.hour)}, then ${s.rest} more makes ${digital(s.ans)}.`;
  },
  correct: (p: number) => `Correct! +${p}`,
  notQuite: 'Not quite',
  question: (n: number, of: number) => `Question ${n} of ${of}`,
  streak: (n: number) => `Streak ${n}`,
  next: 'Next ▶',
  seeScore: 'See score',
  rightAnswers: 'Right answers',
  topics: {
    oclock: 'o’clock times',
    half: 'half past',
    quarter: 'quarter past and to',
    five: 'five-minute times',
    minute: 'exact minutes',
    elapsed: 'time later on',
  } as Record<string, string>,
  share: (right: number, of: number) => `PocketArcade Clock Wise · ${right}/${of} right`,
  title: 'Clock Wise',
  dayBtn: (s: number, n: number) => `⭐ A Day Out · ${s}/${n}`,
  dayHint: 'Twelve moments of a day: read and set clocks',
  classic: '▶ Classic quiz',
  classicHint: 'Ten clocks at your chosen level',
  dayTitle: 'A Day Out',
  dayStatus: (s: number) => `A Day Out ★ ${s}`,
  scenes: { wake: 'Wake up', breakfast: 'Breakfast', bus: 'The bus', school: 'School', break: 'Playtime', lunch: 'Lunch', park: 'The park', swim: 'Swimming', tea: 'Teatime', film: 'A film', dinner: 'Dinner', bed: 'Bedtime' },
  kinds: { read: 'Read', set: 'Set' },
  setTo: (words: string, digits: string | null) => `Set the clock to ${words}${digits ? ` (${digits})` : ''}.`,
  setLater: (start: Time, add: number) => `It’s ${digital(start)}. Show the time ${add} minutes later.`,
  dragHint: 'Drag the long hand round; the short hand follows',
  hourDown: '−1 hour',
  hourUp: '+1 hour',
  check: 'Check ✓',
  youSet: (t: string) => `You set ${t}. The green hands show where they go.`,
  momentDone: 'On time!',
  firstTry: (n: number, all: number) => `${n} of ${all} right first time`,
  nextMoment: '▶ Next moment',
  again: '↻ Play again',
  map: '☰ The day',
  back: '‹ Back',
};

const es: typeof en = {
  words: esWords,
  whatTime: '¿Qué hora es?',
  elapsed: (start, add) => `${esIs(start.h)} ${digital(start)}. ¿Qué hora será dentro de ${add} minutos?`,
  explainRead: (t) =>
    t.m === 0
      ? `La aguja larga apunta arriba, al 12, y la corta al ${t.h}: ${digital(t)}, ${esWords(t)}.`
      : `Aguja corta: pasado el ${t.h}. Aguja larga: ${t.m} minutos${t.m % 5 === 0 ? ` (en el ${t.m / 5})` : ''}. ${esIs(t.h)} ${digital(t)}: ${esWords(t)}.`,
  explainElapsed: (start, add) => {
    const s = steps(start, add);
    if (!s.crosses) return `${start.m} + ${add} = ${start.m + add} minutos, en la misma hora: ${digital(s.ans)}.`;
    return s.rest === 0
      ? `Con ${s.toHour} minutos se llega de ${digital(start)} a ${digital(s.hour)}.`
      : `Con ${s.toHour} minutos se llega de ${digital(start)} a ${digital(s.hour)}, y ${s.rest} más dan ${digital(s.ans)}.`;
  },
  correct: (p) => `¡Correcto! +${p}`,
  notQuite: 'Casi',
  question: (n, of) => `Pregunta ${n} de ${of}`,
  streak: (n) => `Racha ${n}`,
  next: 'Siguiente ▶',
  seeScore: 'Ver puntuación',
  rightAnswers: 'Aciertos',
  topics: {
    oclock: 'las horas en punto',
    half: 'las medias',
    quarter: 'los cuartos',
    five: 'los múltiplos de cinco',
    minute: 'los minutos sueltos',
    elapsed: 'calcular la hora después',
  },
  share: (right, of) => `PocketArcade Clock Wise · ${right}/${of} aciertos`,
  title: 'Clock Wise',
  dayBtn: (s, n) => `⭐ Un día fuera · ${s}/${n}`,
  dayHint: 'Doce momentos del día: lee y pon relojes',
  classic: '▶ Prueba clásica',
  classicHint: 'Diez relojes en tu nivel',
  dayTitle: 'Un día fuera',
  dayStatus: (s) => `Un día fuera ★ ${s}`,
  scenes: { wake: 'Despertar', breakfast: 'Desayuno', bus: 'El autobús', school: 'El colegio', break: 'Recreo', lunch: 'Comida', park: 'El parque', swim: 'Natación', tea: 'Merienda', film: 'Una película', dinner: 'Cena', bed: 'A dormir' },
  kinds: { read: 'Leer', set: 'Poner' },
  setTo: (words, digits) => `Pon el reloj a ${words}${digits ? ` (${digits})` : ''}.`,
  setLater: (start, add) => `${esIs(start.h)} ${digital(start)}. Pon la hora ${add} minutos después.`,
  dragHint: 'Arrastra la aguja larga; la corta la sigue',
  hourDown: '−1 hora',
  hourUp: '+1 hora',
  check: 'Comprobar ✓',
  youSet: (t) => `Pusiste ${t}. Las agujas verdes muestran dónde van.`,
  momentDone: '¡A tiempo!',
  firstTry: (n, all) => `${n} de ${all} a la primera`,
  nextMoment: '▶ Siguiente momento',
  again: '↻ Otra vez',
  map: '☰ El día',
  back: '‹ Volver',
};

export const STRINGS = { en, es };
