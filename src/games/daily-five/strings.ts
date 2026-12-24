const en = {
  title: 'Daily Five',
  /** null: the English word lists in shared/words-en5.ts. */
  answers: null as string | null,
  /** Spanish has no full word list here, so any five letters count as a guess. */
  checkWords: true,
  enter: 'Enter',
  short: 'Not enough letters',
  unknown: 'Not in the word list',
  loading: 'Loading words…',
  hint: 'Type or tap a five-letter word',
  puzzle: (n: number) => `Puzzle #${n} · type or tap a word`,
  won: ['Genius!', 'Brilliant!', 'Great!', 'Nice!', 'Good!', 'Phew!'],
  lost: (w: string) => `The word was ${w}`,
  status: (n: number, of: number) => `Guess ${n} of ${of}`,
  share: (num: number, tries: string) => `Daily Five #${num} ${tries}/6`,
};

const es: typeof en = {
  title: 'Daily Five',
  answers:
    'ABRILACEROAGUJAALDEAALTARAMIGOANCHOANIMOARBOLARENAARROZASTROATLASAUTORAVENAAVIONBAILEBALONBANCOBARCOBARROBOLSABOTONBRAZOBRISABUENOBURROCABLECABRACAJONCALLECALMACALORCAMPOCANALCANTOCARNECARTACASCOCAUSACEBRACERDOCESTACIELOCINTACIRCOCLAVECLIMACOBRECOCHECOLORCORALCORTECOSTACREMACUEROCUEVACURSODANZADIOSADUCHADULCEDUQUEENEROERIZOESTARFAROLFERIAFIBRAFIRMAFLACOFLOJOFONDOFORMAFRESAFRUTAFUEGOGALLOGANSOGASTOGENTEGLOBOGOLPEGORRAGRANOGRUPOGUAPOHACHAHIELOHOGARHONGOHORNOHOTELHUESOHUEVOHUMORIDEALIGUALJAMONJARRAJOVENJUEGOJUGARJULIOJUNIOJUNTOLAPIZLARGOLECHELENTOLETRALIBROLIMONLINEALISTOLLAVELLENOLUGARMADREMANGOMANTAMARCOMAREAMARZOMEDIOMELONMETALMETROMIEDOMONTEMORALMOTORMUNDOMUSEONARIZNEGRONIEVENOBLENOCHENORTENOVIONUEVOOCASOOLIVOORDENOSTRAPADREPALMAPANDAPAPELPAREDPARTEPASTOPATIOPAUSAPECHOPEINEPERLAPERROPIANOPIEZAPISTAPLATOPLAYAPLAZAPLUMAPOEMAPOLLOPRADOPRIMOPUNTOQUESORADIORANGORATONREINORELOJRIEGORITMOROBLERUEDARUIDOSABERSALSASALTOSELVASENDASIGLOSILLASOBRESOLARSUELOTABLATALLATARDETECHOTELONTIGRETINTATORRETRAJETRIGOTROZOVALLEVAPORVENTAVERDEVIAJEVIDEOVIEJOVUELOYEGUAZORROCERCAPRISANIVELHABERCOMERBEBERVIVIRLEJOSMENOSANTESDESDEMUCHONUNCAACTORBESAR',
  checkWords: false,
  enter: 'Enviar',
  short: 'Faltan letras',
  unknown: 'No está en la lista',
  loading: 'Cargando palabras…',
  hint: 'Escribe o toca una palabra de cinco letras',
  puzzle: (n) => `Reto n.º ${n} · escribe o toca una palabra`,
  won: ['¡Genial!', '¡Brillante!', '¡Muy bien!', '¡Bien!', '¡Bien hecho!', '¡Por poco!'],
  lost: (w) => `La palabra era ${w}`,
  status: (n, of) => `Intento ${n} de ${of}`,
  share: (num, tries) => `Daily Five n.º ${num} ${tries}/6`,
};

// Chinese
const zh: typeof en = {
  title: '每日五字母',
  /** The puzzle stays in English: null means the lists in shared/words-en5.ts. */
  answers: null,
  checkWords: true,
  enter: '确定',
  short: '字母不够',
  unknown: '词表里没有',
  loading: '正在加载单词…',
  hint: '输入或点出一个五字母英文单词',
  puzzle: (n) => `第 ${n} 题 · 输入或点出单词`,
  won: ['天才！', '精彩！', '很棒！', '不错！', '可以！', '好险！'],
  lost: (w) => `单词是 ${w}`,
  status: (n, of) => `第 ${n}/${of} 次猜测`,
  share: (num, tries) => `每日五字母 #${num} ${tries}/6`,
};

export const STRINGS = { en, es, zh };
