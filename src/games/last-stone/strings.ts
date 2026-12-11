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
export const STRINGS = { en, es };
