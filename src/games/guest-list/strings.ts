const en = {
  title: 'GUEST LIST',
  tagline: 'Never forget a face.',
  tips: {
    0: 'Guests arrive one at a time and tell you their names. Then the party starts: greet each one by name. Link the name to something about the face.',
    5: 'Now each guest also asks for a treat. Bring the right one.',
    13: 'It is warm inside. Guests change their tops after the door, so look at faces.',
  } as Record<number, string>,
  door: (n: number, of: number) => `At the door: ${n} of ${of}`,
  party: (n: number, of: number) => `At the party: ${n} of ${of}`,
  hi: (n: string) => `Hi, I’m ${n}!`,
  want: (t: string) => `${t} for me, please.`,
  next: 'Got it ➜',
  who: 'Who is this?',
  what: (n: string) => `What did ${n} want?`,
  why: (got: number, of: number) => (got === of ? `All ${of} right. What a host!` : `${got} of ${of} right.`),
};
const es: typeof en = {
  title: 'GUEST LIST',
  tagline: 'Nunca olvides una cara.',
  tips: {
    0: 'Los invitados llegan uno a uno y te dicen su nombre. Luego empieza la fiesta: saluda a cada quien por su nombre. Relaciona el nombre con algo de la cara.',
    5: 'Ahora cada invitado pide algo de comer. Llévale lo correcto.',
    13: 'Dentro hace calor. Los invitados se cambian la ropa, así que fíjate en las caras.',
  },
  door: (n, of) => `En la puerta: ${n} de ${of}`,
  party: (n, of) => `En la fiesta: ${n} de ${of}`,
  hi: (n) => `¡Hola, soy ${n}!`,
  want: (t) => `Para mí ${t}, por favor.`,
  next: 'Listo ➜',
  who: '¿Quién es?',
  what: (n) => `¿Qué quería ${n}?`,
  why: (got, of) => (got === of ? `¡${of} de ${of}! Una fiesta perfecta.` : `${got} de ${of} aciertos.`),
};
export const STRINGS = { en, es };
