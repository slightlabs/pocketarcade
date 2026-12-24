import type { Claim, Kind } from './logic';

export const NAMES = ['Ada', 'Bo', 'Cleo', 'Dev', 'Edo', 'Fay', 'Gus'];
const N = (i: number) => NAMES[i]!;
/** Names as the speaker would say them. */
const enPair = (me: number, a: number, b: number) => (a === me ? `${N(b)} and I` : b === me ? `${N(a)} and I` : `${N(a)} and ${N(b)}`);
const esPair = (me: number, a: number, b: number) => (a === me ? `${N(b)} y yo` : b === me ? `${N(a)} y yo` : `${N(a)} y ${N(b)}`);

const en = {
  title: 'TWO FACES',
  tagline: 'Some always tell the truth. The rest always lie. Who is who?',
  tips: {
    0: 'Each islander always tells the truth or always lies. Read what they say, then tap each mask: blue for truth, red for lies. Everything must fit at once.',
    7: 'Some now count the liars. Try supposing one person lies, and see where it leads.',
    15: '"Bo would say that Cleo lies." Work out what Bo would really say, if Bo were honest, and if Bo were a liar.',
    23: 'One of them is now the Trickster (yellow), who may say anything. A trickster is neither a liar nor a truth-teller.',
  } as Record<number, string>,
  check: 'Check',
  fill: 'Give everyone a mask first',
  oneTrick: 'There is exactly one Trickster',
  clash: (i: number) => `What ${N(i)} says doesn't fit`,
  left: (n: number) => (n === 1 ? '1 check left' : `${n} checks left`),
  kind: { true: 'TRUTH', liar: 'LIAR', trick: 'TRICKSTER' } as Record<Kind, string>,
  why: (w: Kind[]) => {
    const liars = w.flatMap((k, i) => (k === 'liar' ? [N(i)] : []));
    const t = w.indexOf('trick');
    return `${liars.length ? `Liars: ${liars.join(', ')}.` : 'Nobody lies.'}${t >= 0 ? ` Trickster: ${N(t)}.` : ''}`;
  },
  say: (c: Claim, me: number): string => {
    switch (c.k) {
      case 'is': return c.v === 'true' ? `${N(c.a)} tells the truth.` : `${N(c.a)} is a liar.`;
      case 'same': return `${enPair(me, c.a, c.b)} are the same kind.`;
      case 'differ': return `${enPair(me, c.a, c.b)} are different kinds.`;
      case 'exactly': return c.n === 1 ? 'Exactly one of us all is a liar.' : `Exactly ${c.n} of us all are liars.`;
      case 'atLeast': return `At least ${c.n} of us all are liars.`;
      case 'either': return `At least one of ${c.a === me || c.b === me ? `me and ${N(c.a === me ? c.b : c.a)}` : `${N(c.a)} and ${N(c.b)}`} is a liar.`;
      case 'both': return `${enPair(me, c.a, c.b)} are both liars.`;
      case 'would': return `${N(c.a)} would say that ${N(c.b)} ${c.v === 'true' ? 'tells the truth' : 'is a liar'}.`;
    }
  },
};
const es: typeof en = {
  title: 'TWO FACES',
  tagline: 'Unos siempre dicen la verdad. Los demás siempre mienten. ¿Quién es quién?',
  tips: {
    0: 'Cada isleño siempre dice la verdad o siempre miente. Lee lo que dicen y toca cada máscara: azul verdad, roja mentira. Todo debe encajar a la vez.',
    7: 'Algunos cuentan ahora a los mentirosos. Supón que alguien miente y mira adónde te lleva.',
    15: '«Bo diría que Cleo miente.» Piensa qué diría Bo si fuera sincero y qué diría si mintiera.',
    23: 'Uno de ellos es ahora el Bromista (amarillo), que puede decir cualquier cosa. No cuenta ni como mentiroso ni como sincero.',
  },
  check: 'Comprobar',
  fill: 'Primero pon máscara a todos',
  oneTrick: 'Hay exactamente un Bromista',
  clash: (i) => `Lo que dice ${N(i)} no encaja`,
  left: (n) => (n === 1 ? 'Queda 1 intento' : `Quedan ${n} intentos`),
  kind: { true: 'VERDAD', liar: 'MIENTE', trick: 'BROMISTA' },
  why: (w) => {
    const liars = w.flatMap((k, i) => (k === 'liar' ? [N(i)] : []));
    const t = w.indexOf('trick');
    return `${liars.length ? `Mienten: ${liars.join(', ')}.` : 'Nadie miente.'}${t >= 0 ? ` Bromista: ${N(t)}.` : ''}`;
  },
  say: (c, me) => {
    const mine = 'a' in c && 'b' in c && (c.a === me || c.b === me);
    switch (c.k) {
      case 'is': return c.v === 'true' ? `${N(c.a)} dice la verdad.` : `${N(c.a)} miente.`;
      case 'same': return `${esPair(me, c.a, c.b)} ${mine ? 'somos' : 'son'} del mismo tipo.`;
      case 'differ': return `${esPair(me, c.a, c.b)} ${mine ? 'somos' : 'son'} de tipos distintos.`;
      case 'exactly': return c.n === 1 ? 'De todos nosotros, miente exactamente uno.' : `De todos nosotros, mienten exactamente ${c.n}.`;
      case 'atLeast': return `De todos nosotros, mienten al menos ${c.n}.`;
      case 'either': return `Entre ${esPair(me, c.a, c.b)}, al menos uno miente.`;
      case 'both': return `${esPair(me, c.a, c.b)} ${mine ? 'mentimos' : 'mienten'} los dos.`;
      case 'would': return `${N(c.a)} diría que ${N(c.b)} ${c.v === 'true' ? 'dice la verdad' : 'miente'}.`;
    }
  },
};
// Chinese
const zhPair = (me: number, a: number, b: number) => (a === me ? `我和 ${N(b)} ` : b === me ? `我和 ${N(a)} ` : `${N(a)} 和 ${N(b)} `);

const zh: typeof en = {
  title: '真假面具',
  tagline: '有人永远说真话，其余永远说谎。谁是谁？',
  tips: {
    0: '每位岛民要么永远说真话，要么永远说谎。读他们的话，再点面具：蓝色是真话，红色是谎话。所有话必须同时成立。',
    7: '现在有人会数说谎者。试着假设某人说谎，看看会推出什么。',
    15: '“Bo 会说 Cleo 是说谎者。”想想 Bo 真正会怎么说：如果 Bo 诚实呢？如果 Bo 说谎呢？',
    23: '现在其中一位是捣蛋鬼（黄色），什么都可能说。捣蛋鬼既不算说谎者，也不算说真话的人。',
  },
  check: '检查',
  fill: '先给每个人戴上面具',
  oneTrick: '正好有一位捣蛋鬼',
  clash: (i) => `${N(i)} 说的话对不上`,
  left: (n) => `还可检查 ${n} 次`,
  kind: { true: '真话', liar: '说谎', trick: '捣蛋鬼' },
  why: (w) => {
    const liars = w.flatMap((k, i) => (k === 'liar' ? [N(i)] : []));
    const t = w.indexOf('trick');
    return `${liars.length ? `说谎者：${liars.join('、')}。` : '没有人说谎。'}${t >= 0 ? `捣蛋鬼：${N(t)}。` : ''}`;
  },
  say: (c, me) => {
    switch (c.k) {
      case 'is': return c.v === 'true' ? `${N(c.a)} 说真话。` : `${N(c.a)} 是说谎者。`;
      case 'same': return `${zhPair(me, c.a, c.b)}是同一类人。`;
      case 'differ': return `${zhPair(me, c.a, c.b)}是不同类的人。`;
      case 'exactly': return `我们所有人中正好有 ${c.n} 个说谎者。`;
      case 'atLeast': return `我们所有人中至少有 ${c.n} 个说谎者。`;
      case 'either': return `${zhPair(me, c.a, c.b)}中至少有一个是说谎者。`;
      case 'both': return `${zhPair(me, c.a, c.b)}都是说谎者。`;
      case 'would': return `${N(c.a)} 会说 ${N(c.b)} ${c.v === 'true' ? '说真话' : '是说谎者'}。`;
    }
  },
};

export const STRINGS = { en, es, zh };
