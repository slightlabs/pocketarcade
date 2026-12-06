const en = {
  status: (gem: number, stones: number) => `Best gem ${gem} · Stone in ${stones}`,
  share: (gem: number, broken: number) => `I dug up a level ${gem} gem and smashed ${broken} stones in Gem Quarry!`,
};

const es: typeof en = {
  status: (gem, stones) => `Mejor gema ${gem} · Piedra en ${stones}`,
  share: (gem, broken) => `¡Saqué una gema de nivel ${gem} y rompí ${broken} piedras en Gem Quarry!`,
};

export const STRINGS = { en, es };
