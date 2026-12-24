import type { Rule } from './logic';

const list = (a: number[], or: string) => (a.length < 2 ? a.join() : `${a.slice(0, -1).join(', ')} ${or} ${a[a.length - 1]}`);
const en = {
  title: 'LAST STONE',
  tagline: 'Outwit a computer that never slips. You always start ahead.',
  tips: {
    0: 'Take turns. Tap stones to choose how many, then press Take. Whoever takes the LAST stone wins. The computer plays perfectly, but you can always win from the start.',
    6: 'Now there are piles. Take as many as you like, but only from one pile each turn.',
    13: 'Several piles again, but take at most three at a time.',
    17: 'Strange rules: only certain numbers may be taken. Work up from the end.',
    25: 'All change! Whoever takes the last stone now LOSES.',
  } as Record<number, string>,
  rule: (r: Rule) => (r.takes ? `Take ${list(r.takes, 'or')} at a time` : 'Take any number from one pile'),
  goal: (loses: boolean): string => (loses ? 'Last stone LOSES' : 'Last stone WINS'),
  you: 'Your turn',
  they: 'Old Moss is thinking…',
  take: (n: number) => (n ? `Take ${n}` : 'Tap stones to take'),
  bad: "You can't take that many",
  back: 'That let Moss win. Take it back!',
  won: 'You win. ',
  lost: 'Old Moss wins. ',
  idea: (r: Rule) =>
    r.idea === 'cycle'
      ? `Always leave a multiple of ${r.takes!.length + 1}, and you can answer anything.`
      : r.idea === 'odd'
        ? 'Work up from zero: mark each number as safe to leave if every move from it hands over the win.'
        : r.idea === 'nim'
          ? 'Break each pile into 8s, 4s, 2s and 1s. Leave every size an even number of times, like two equal piles.'
          : r.idea === 'capped'
            ? 'Only the remainder of each pile after dividing by 4 matters. Balance those as if they were small piles.'
            : 'Balance the piles as usual, until only one big pile is left. Then leave an odd number of single stones.',
};
const es: typeof en = {
  title: 'LAST STONE',
  tagline: 'Gana a un ordenador que nunca falla. Siempre empiezas con ventaja.',
  tips: {
    0: 'Por turnos, toca piedras para elegir cuántas y pulsa Tomar. Gana quien toma la ÚLTIMA. El ordenador juega perfecto, pero desde el principio siempre puedes ganar.',
    6: 'Ahora hay montones. Toma las que quieras, pero solo de un montón por turno.',
    13: 'Otra vez varios montones, pero como mucho tres piedras por turno.',
    17: 'Reglas raras: solo se pueden tomar ciertos números. Piensa desde el final.',
    25: '¡Todo cambia! Ahora quien toma la última piedra PIERDE.',
  },
  rule: (r) => (r.takes ? `Toma ${list(r.takes, 'o')} por turno` : 'Toma las que quieras de un montón'),
  goal: (loses) => (loses ? 'La última PIERDE' : 'La última GANA'),
  you: 'Tu turno',
  they: 'El Viejo Musgo piensa…',
  take: (n) => (n ? `Tomar ${n}` : 'Toca piedras para tomar'),
  bad: 'No puedes tomar tantas',
  back: 'Con eso ganaba Musgo. ¡Vuelve atrás!',
  won: 'Ganas. ',
  lost: 'Gana el Viejo Musgo. ',
  idea: (r) =>
    r.idea === 'cycle'
      ? `Deja siempre un múltiplo de ${r.takes!.length + 1} y podrás responder a todo.`
      : r.idea === 'odd'
        ? 'Sube desde cero: un número es seguro si cualquier jugada desde él regala la victoria.'
        : r.idea === 'nim'
          ? 'Parte cada montón en 8, 4, 2 y 1. Deja cada tamaño un número par de veces, como dos montones iguales.'
          : r.idea === 'capped'
            ? 'Solo importa lo que sobra de cada montón al dividir entre 4. Equilibra esos restos como si fueran montones.'
            : 'Equilibra como siempre hasta que quede un solo montón grande. Entonces deja un número impar de piedras sueltas.',
};
// Chinese
const zh: typeof en = {
  title: '最后一石',
  tagline: '智胜从不失误的电脑。开局总是你占优。',
  tips: {
    0: '轮流进行。点石子选择数量，再点“拿走”。取走最后一颗的人获胜。电脑下得完美，但你从开局总能赢。',
    6: '现在有好几堆。想拿多少都行，但每回合只能从一堆里拿。',
    13: '又是几堆，但每次最多拿三颗。',
    17: '奇怪的规则：只能拿特定的数量。从结尾倒推。',
    25: '规则反转！现在取走最后一颗的人输。',
  },
  rule: (r) => (r.takes ? `每次拿 ${list(r.takes, '或')} 颗` : '从一堆里拿任意数量'),
  goal: (loses) => (loses ? '拿到最后一颗者输' : '拿到最后一颗者赢'),
  you: '你的回合',
  they: '老莫斯思考中…',
  take: (n) => (n ? `拿走 ${n} 颗` : '点石子来拿'),
  bad: '不能拿这么多',
  back: '这一步会让莫斯赢，收回来吧！',
  won: '你赢了。',
  lost: '老莫斯赢了。',
  idea: (r) =>
    r.idea === 'cycle'
      ? `每次都留下 ${r.takes!.length + 1} 的倍数，怎么都能应对。`
      : r.idea === 'odd'
        ? '从零开始推：如果从某个数怎么走都会让对方赢，那它就是可以安全留下的数。'
        : r.idea === 'nim'
          ? '把每堆拆成 8、4、2、1。让每种大小都出现偶数次，就像两堆相等一样。'
          : r.idea === 'capped'
            ? '只看每堆除以 4 的余数，把它们当作小堆来平衡。'
            : '照常平衡各堆，直到只剩一个大堆。然后留下奇数个单颗。',
};

export const STRINGS = { en, es, zh };
