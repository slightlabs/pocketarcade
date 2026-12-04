const en = {
  ordinal: (n: number) => ['1st', '2nd', '3rd', '4th'][n - 1] ?? `${n}th`,
  status: (race: number, of: number, place: string, dots: string) => `Race ${race}/${of} · ${place} · Nitro ${dots}`,
  nearMiss: 'Near miss +10',
  overtake: 'Overtake +20',
  share: (line: string, sweep: boolean, score: number) => `Neon Rally cup ${line}${sweep ? ' — clean sweep!' : ''}\n${score} points in PocketArcade`,
  tracks: ['Harbor Loop', 'Dune Run', 'Neon Night'],
  raceCard: (n: number, track: string) => `Race ${n} · ${track}`,
  go: 'GO!',
  finish: (place: string) => `${place}!`,
  after: (points: number, more: boolean) => `+${points} · ${more ? 'next race…' : 'cup over'}`,
};

const es: typeof en = {
  ordinal: (n) => `${n}º`,
  status: (race, of, place, dots) => `Carrera ${race}/${of} · ${place} · Nitro ${dots}`,
  nearMiss: 'Por los pelos +10',
  overtake: 'Adelantamiento +20',
  share: (line, sweep, score) => `Copa Neon Rally ${line}${sweep ? ' — ¡todas ganadas!' : ''}\n${score} puntos en PocketArcade`,
  tracks: ['Vuelta al Puerto', 'Ruta de Dunas', 'Noche de Neón'],
  raceCard: (n, track) => `Carrera ${n} · ${track}`,
  go: '¡YA!',
  finish: (place) => `¡${place}!`,
  after: (points, more) => `+${points} · ${more ? 'siguiente carrera…' : 'fin de la copa'}`,
};

export const STRINGS = { en, es };
