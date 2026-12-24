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
// Chinese
const zh: typeof en = {
  title: '宾客名单',
  tagline: '过目不忘每张脸。',
  tips: {
    0: '宾客一个个到来并告诉你名字。然后派对开始：叫出每个人的名字。把名字和脸上的特征联系起来。',
    5: '现在每位宾客还会要一份点心，要送对。',
    13: '里面很暖和。宾客进门后会换上衣，所以要看脸。',
  },
  door: (n, of) => `门口：${n}/${of}`,
  party: (n, of) => `派对上：${n}/${of}`,
  hi: (n) => `你好，我是 ${n}！`,
  want: (t) => `请给我${t}。`,
  next: '记住了 ➜',
  who: '这是谁？',
  what: (n) => `${n} 要的是什么？`,
  why: (got, of) => (got === of ? `${of} 个全对，真是好主人！` : `${of} 个里答对 ${got} 个。`),
};

export const STRINGS = { en, es, zh };
