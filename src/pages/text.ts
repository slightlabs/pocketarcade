import type { Category } from '../registry/kit';

/** Copy for the static pages. Only the page generator loads this; it is never part of the app bundle. */
export interface PageText {
  htmlLang: string;
  otherLanguage: string;
  allGames: string;
  play: string;
  playDaily: string;
  playShared: string;
  playHint: string;
  gameTitle: (game: string) => string;
  screenshot: (game: string) => string;
  howTo: (game: string) => string;
  touch: string;
  keyboard: string;
  good: string;
  free: string;
  offline: string;
  saves: string;
  daily: string;
  players: string;
  moreIn: (collection: string) => string;
  indexTitle: (n: number) => string;
  indexHeading: (n: number) => string;
  indexIntro: string;
  collectionSuffix: string;
  about: string;
  collections: Record<Category, { name: string; intro: string }>;
}

/** Page address of each collection: words people search for, shared by every language. */
export const COLLECTION_SLUGS: Record<Category, string> = {
  arcade: 'arcade-games',
  puzzle: 'puzzle-games',
  strategy: 'strategy-games',
  sim: 'simulation-games',
  adventure: 'adventure-games',
  sports: 'sports-games',
  cards: 'card-games',
  board: 'board-games',
  words: 'word-games',
  brain: 'brain-games',
  iq: 'iq-games',
  maths: 'maths-games-for-kids',
  kids: 'games-for-kids',
  versus: 'two-player-games',
};

export const en: PageText = {
  htmlLang: 'en',
  otherLanguage: 'Español',
  allGames: 'All games',
  play: 'Play now',
  playDaily: 'Play the daily puzzle',
  playShared: 'Open what was shared with you',
  playHint: 'Opens in your browser. Nothing to download, no account.',
  gameTitle: (game) => `${game} — play free, no ads | PocketArcade`,
  screenshot: (game) => `Screenshot of ${game}`,
  howTo: (game) => `How to play ${game}`,
  touch: 'Touch',
  keyboard: 'Keyboard',
  good: 'Good to know',
  free: 'Free, with no ads, no account and no tracking.',
  offline: 'Works offline once PocketArcade has loaded, on phones, tablets and computers.',
  saves: 'Saves your progress on your device, so you can come back to it.',
  daily: 'Has a daily puzzle that is the same for everyone.',
  players: 'Two people can play on one device.',
  moreIn: (collection) => `More ${collection.toLowerCase()}`,
  indexTitle: (n) => `All ${n} free games, no ads | PocketArcade`,
  indexHeading: (n) => `All ${n} games`,
  indexIntro:
    'Every game in PocketArcade is free and open source, with no ads, no account and no tracking. Play in your browser, or install it and keep playing offline.',
  collectionSuffix: 'free, no ads',
  about: 'PocketArcade is a free, open-source arcade for phones, tablets and computers.',
  collections: {
    arcade: { name: 'Arcade games', intro: 'Quick reactions and one more go: snakes, bricks, platformers, pinball and more.' },
    puzzle: { name: 'Puzzle games', intro: 'Take your time and think it through, from Sudoku and Mines to original puzzles you won’t have met before.' },
    strategy: { name: 'Strategy games', intro: 'Plan ahead, hold your ground and outthink the computer in tactics, tower defence and conquest.' },
    sim: { name: 'Simulation games', intro: 'Build something and watch it grow: run a shop, trade for a fortune or look after a world of your own.' },
    adventure: { name: 'Adventure games', intro: 'Explore, collect and grow stronger in longer games that save your progress.' },
    sports: { name: 'Sports games', intro: 'Aim, time it right and win, in short matches you can finish on a break.' },
    cards: { name: 'Card and tile games', intro: 'Solitaire, trick-taking games, mahjong tiles and original card duels, against the computer or on your own.' },
    board: { name: 'Board games', intro: 'Classic board games against the computer, or pass one device between two players.' },
    words: { name: 'Word games', intro: 'Guess, spell, search and unscramble.' },
    brain: { name: 'Brain games', intro: 'Short exercises in memory, logic and mental maths, with a history of your scores kept on your device.' },
    iq: { name: 'IQ games', intro: 'Patterns, sequences and spatial puzzles in the style of reasoning tests. They are for practice and fun, and don’t measure your IQ.' },
    maths: { name: 'Maths games for kids', intro: 'Counting, adding, times tables, shapes, time, money and charts, as short games with no ads, no account and no tracking, at home or in class.' },
    kids: { name: 'Games for kids', intro: 'Gentle, colourful games for children. There are no ads, no purchases, no chat and no account.' },
    versus: { name: 'Two-player games', intro: 'Share one phone, tablet or keyboard and play against each other.' },
  },
};

export const es: PageText = {
  htmlLang: 'es',
  otherLanguage: 'English',
  allGames: 'Todos los juegos',
  play: 'Jugar ahora',
  playDaily: 'Jugar el reto diario',
  playShared: 'Abrir lo que te han compartido',
  playHint: 'Se abre en tu navegador. Sin descargas ni cuentas.',
  gameTitle: (game) => `${game}: juega gratis y sin anuncios | PocketArcade`,
  screenshot: (game) => `Captura de ${game}`,
  howTo: (game) => `Cómo se juega a ${game}`,
  touch: 'Táctil',
  keyboard: 'Teclado',
  good: 'Conviene saber',
  free: 'Gratis, sin anuncios, sin cuenta y sin rastreo.',
  offline: 'Funciona sin conexión una vez cargado PocketArcade, en móviles, tabletas y ordenadores.',
  saves: 'Guarda tu progreso en tu dispositivo para que sigas cuando quieras.',
  daily: 'Tiene un reto diario, igual para todo el mundo.',
  players: 'Pueden jugar dos personas en un mismo dispositivo.',
  moreIn: (collection) => `Más ${collection.toLowerCase()}`,
  indexTitle: (n) => `Los ${n} juegos gratis y sin anuncios | PocketArcade`,
  indexHeading: (n) => `Los ${n} juegos`,
  indexIntro:
    'Todos los juegos de PocketArcade son gratis y de código abierto, sin anuncios, sin cuenta y sin rastreo. Juega en el navegador o instálalo y sigue jugando sin conexión.',
  collectionSuffix: 'gratis y sin anuncios',
  about: 'PocketArcade es una sala de juegos gratuita y de código abierto para móviles, tabletas y ordenadores.',
  collections: {
    arcade: { name: 'Juegos de arcade', intro: 'Reflejos rápidos y una partida más: serpientes, ladrillos, plataformas, pinball y mucho más.' },
    puzzle: { name: 'Juegos de puzles', intro: 'Piensa con calma, desde Sudoku y Mines hasta puzles originales que no habrás visto antes.' },
    strategy: { name: 'Juegos de estrategia', intro: 'Planifica, resiste y supera al ordenador en táctica, defensa de torres y conquista.' },
    sim: { name: 'Juegos de simulación', intro: 'Construye algo y míralo crecer: lleva una tienda, comercia o cuida de tu propio mundo.' },
    adventure: { name: 'Juegos de aventura', intro: 'Explora, reúne objetos y hazte más fuerte en juegos largos que guardan tu progreso.' },
    sports: { name: 'Juegos de deportes', intro: 'Apunta, acierta el momento y gana en partidos cortos.' },
    cards: { name: 'Juegos de cartas y fichas', intro: 'Solitarios, juegos de bazas, fichas de mahjong y duelos de cartas originales.' },
    board: { name: 'Juegos de mesa', intro: 'Juegos de mesa clásicos contra el ordenador, o entre dos en un mismo dispositivo.' },
    words: { name: 'Juegos de palabras', intro: 'Adivina, deletrea, busca y ordena letras.' },
    brain: { name: 'Juegos mentales', intro: 'Ejercicios cortos de memoria, lógica y cálculo, con un historial de puntuaciones guardado en tu dispositivo.' },
    iq: { name: 'Juegos de CI', intro: 'Patrones, secuencias y puzles espaciales al estilo de los test de razonamiento. Sirven para practicar y divertirse; no miden tu CI.' },
    maths: { name: 'Juegos de matemáticas para niños', intro: 'Contar, sumar, tablas de multiplicar, formas, horas, dinero y gráficos, en juegos cortos sin anuncios, sin cuenta y sin rastreo, en casa o en clase.' },
    kids: { name: 'Juegos para niños', intro: 'Juegos tranquilos y coloridos. Sin anuncios, sin compras, sin chat y sin cuenta.' },
    versus: { name: 'Juegos para dos jugadores', intro: 'Compartid un móvil, una tableta o un teclado y jugad el uno contra el otro.' },
  },
};
