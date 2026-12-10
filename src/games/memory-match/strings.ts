import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: '6 pairs', normal: '8 pairs', hard: '10 pairs' })[l],
  turns: (n: number) => `${n} turn${n === 1 ? '' : 's'}`,
  found: (f: number, all: number) => `${f} of ${all} pairs`,
  allFound: 'All found!',
  share: (l: Difficulty, turns: number) => `Memory Match: ${{ easy: 6, normal: 8, hard: 10 }[l]} pairs in ${turns} turns`,
  title: 'Memory Match',
  trail: (s: number, n: number) => `⭐ Sticker Trail · ${s}/${n}`,
  trailHint: 'Fifteen boards with twins and swapping cards',
  quick: '▶ Quick game',
  quickHint: 'One board at your chosen size',
  trailTitle: 'Sticker Trail',
  trailTurns: (n: number, par: number) => `${n} turn${n === 1 ? '' : 's'} · par ${par}`,
  trailStatus: (s: number) => `Sticker Trail ★ ${s}`,
  twins: 'Look closely: twins in two colours',
  swaps: 'After a miss, two cards swap',
  cleared: 'Board cleared!',
  next: '▶ Next board',
  again: '↻ Play again',
  map: '☰ Trail',
  back: '‹ Back',
};

const es: typeof en = {
  status: (l) => ({ easy: '6 parejas', normal: '8 parejas', hard: '10 parejas' })[l],
  turns: (n) => `${n} turno${n === 1 ? '' : 's'}`,
  found: (f, all) => `${f} de ${all} parejas`,
  allFound: '¡Todas!',
  share: (l, turns) => `Parejas: ${{ easy: 6, normal: 8, hard: 10 }[l]} parejas en ${turns} turnos`,
  title: 'Parejas',
  trail: (s, n) => `⭐ Camino de pegatinas · ${s}/${n}`,
  trailHint: 'Quince tableros con gemelas y cartas que se cambian',
  quick: '▶ Partida rápida',
  quickHint: 'Un tablero del tamaño que elijas',
  trailTitle: 'Camino de pegatinas',
  trailTurns: (n, par) => `${n} turno${n === 1 ? '' : 's'} · par ${par}`,
  trailStatus: (s) => `Camino ★ ${s}`,
  twins: 'Mira bien: gemelas de dos colores',
  swaps: 'Tras un fallo, dos cartas se cambian',
  cleared: '¡Tablero completado!',
  next: '▶ Siguiente tablero',
  again: '↻ Otra vez',
  map: '☰ Camino',
  back: '‹ Volver',
};

export const STRINGS = { en, es };
