const en = {
  status: (gem: number, stones: number) => `Best gem ${gem} · Stone in ${stones}`,
  share: (gem: number, broken: number) => `I dug up a level ${gem} gem and smashed ${broken} stones in Gem Quarry!`,
};

const es: typeof en = {
  status: (gem, stones) => `Mejor gema ${gem} · Piedra en ${stones}`,
  share: (gem, broken) => `¡Saqué una gema de nivel ${gem} y rompí ${broken} piedras en Gem Quarry!`,
};

// Chinese
const zh: typeof en = {
  status: (gem, stones) => `最高宝石 ${gem} · ${stones} 步后落石`,
  share: (gem, broken) => `我在《宝石矿场》挖出了 ${gem} 级宝石，砸碎了 ${broken} 块石头！`,
};

export const STRINGS = { en, es, zh };
