const en = {
  customer: (n: number, of: number) => `Customer ${n} of ${of}`,
  price: 'Price',
  paid: 'Paid',
  given: (n: number) => `Change so far: ${n}`,
  tapCoins: 'Tap coins to make the change',
  undo: '↶ Undo',
  clear: 'Clear',
  give: 'Give ✓',
  right: (p: number) => `Right change! +${p}`,
  fewestBonus: 'Fewest coins: +5',
  wrong: (gave: number, change: number) => `You gave ${gave}; the change was ${change}`,
  countUp: (price: number, steps: string) => `Count up from ${price}: ${steps}.`,
  fewest: (coins: string, n: number) => `Fewest coins: ${coins} (${n}).`,
  next: 'Next customer ▶',
  finish: 'Close the till',
  share: (right: number, of: number, best: number) => `PocketArcade Spare Change · ${right}/${of} right, ${best} with the fewest coins`,
  rightChange: 'Right change',
  fewestLine: (n: number, of: number, rate: number | null) =>
    `Fewest coins: ${n} of ${of}${rate === null ? '' : ` (lately ${Math.round(rate * 100)}%)`}.`,
};

const es: typeof en = {
  customer: (n, of) => `Cliente ${n} de ${of}`,
  price: 'Precio',
  paid: 'Paga',
  given: (n) => `Cambio por ahora: ${n}`,
  tapCoins: 'Toca monedas para dar el cambio',
  undo: '↶ Deshacer',
  clear: 'Borrar',
  give: 'Dar ✓',
  right: (p) => `¡Cambio correcto! +${p}`,
  fewestBonus: 'Con menos monedas: +5',
  wrong: (gave, change) => `Diste ${gave}; el cambio era ${change}`,
  countUp: (price, steps) => `Cuenta desde ${price}: ${steps}.`,
  fewest: (coins, n) => `Con menos monedas: ${coins} (${n}).`,
  next: 'Siguiente cliente ▶',
  finish: 'Cerrar la caja',
  share: (right, of, best) => `PocketArcade Spare Change · ${right}/${of} bien, ${best} con menos monedas`,
  rightChange: 'Cambios correctos',
  fewestLine: (n, of, rate) => `Con menos monedas: ${n} de ${of}${rate === null ? '' : ` (últimamente, ${Math.round(rate * 100)} %)`}.`,
};

export const STRINGS = { en, es };
