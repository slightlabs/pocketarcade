import type { Part } from './logic';

const en = {
  you: 'You',
  tracks: ['Clover Downs', 'Hayfield Loop', 'Red Mesa', 'Dune Run', 'Frost Hollow', 'Pinecrest', 'Amber Woods', 'Copper Ridge'],
  parts: { engine: ['Engine', 'Top speed and pickup'], tyres: ['Tyres', 'More grip, less slide'], steering: ['Steering', 'Turns in sharper'], nitro: ['Nitro', 'A longer boost'] } as Record<Part, [string, string]>,
  race: (n: number, of: number) => `Race ${n}/${of}`,
  lap: (n: number, of: number) => `Lap ${n}/${of}`,
  go: 'GO!',
  finalLap: 'Final lap!',
  results: 'Results',
  garage: 'Garage',
  next: (name: string) => `▶ Race at ${name}`,
  standings: 'Championship',
  pts: (n: number) => `${n} pts`,
  prize: (n: number) => `Prize ◆${n}`,
  buy: (c: number) => (Number.isFinite(c) ? `◆${c}` : 'Max'),
  champion: 'Champion of the season!',
  over: (p: number) => `Season over: ${p}${['st', 'nd', 'rd'][p - 1] ?? 'th'} overall`,
  nitro: 'NITRO',
  hint: 'Hold left or right of centre to steer · hold NITRO to boost',
  status: (n: number, pos: number) => `Race ${n}/8 · P${pos}`,
  share: (pos: number, wins: number, score: number) => `PocketArcade Dust Rally · ${pos === 1 ? 'champion' : `P${pos} in the championship`} · ${wins} wins · ${score} points`,
};

const es: typeof en = {
  you: 'Tú',
  tracks: ['Prados de Trébol', 'Circuito del Heno', 'Mesa Roja', 'Carrera de Dunas', 'Hondonada Helada', 'Cumbre de Pinos', 'Bosque Ámbar', 'Cresta de Cobre'],
  parts: { engine: ['Motor', 'Velocidad y aceleración'], tyres: ['Neumáticos', 'Más agarre, menos derrape'], steering: ['Dirección', 'Gira más cerrado'], nitro: ['Nitro', 'Un impulso más largo'] },
  race: (n, of) => `Carrera ${n}/${of}`,
  lap: (n, of) => `Vuelta ${n}/${of}`,
  go: '¡YA!',
  finalLap: '¡Última vuelta!',
  results: 'Resultados',
  garage: 'Taller',
  next: (name) => `▶ Correr en ${name}`,
  standings: 'Campeonato',
  pts: (n) => `${n} pts`,
  prize: (n) => `Premio ◆${n}`,
  buy: (c) => (Number.isFinite(c) ? `◆${c}` : 'Máx'),
  champion: '¡Campeón de la temporada!',
  over: (p) => `Fin de temporada: ${p}.º en la general`,
  nitro: 'NITRO',
  hint: 'Mantén a la izquierda o derecha del centro para girar · mantén NITRO para acelerar',
  status: (n, pos) => `Carrera ${n}/8 · P${pos}`,
  share: (pos, wins, score) => `PocketArcade Dust Rally · ${pos === 1 ? 'campeón' : `P${pos} en el campeonato`} · ${wins} victorias · ${score} puntos`,
};

export const STRINGS = { en, es };
