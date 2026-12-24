import { THEMES, type Theme } from './logic';

/** Spanish themes. Words are written without accents, as Spanish word searches usually are. */
const ES_THEMES: Theme[] = [
  { name: 'Animales', words: ['TIGRE', 'CEBRA', 'PANDA', 'NUTRIA', 'ALCE', 'CAMELLO', 'KOALA', 'LLAMA', 'CONEJO', 'TEJON', 'HALCON', 'TORTUGA', 'CASTOR', 'JIRAFA', 'BURRO', 'MORSA', 'LAGARTO', 'HAMSTER'] },
  { name: 'Frutas', words: ['MANZANA', 'MANGO', 'LIMON', 'UVA', 'FRESA', 'MELON', 'CEREZA', 'PLATANO', 'NARANJA', 'PAPAYA', 'GUAYABA', 'KIWI', 'CIRUELA', 'LIMA', 'MORA', 'COCO', 'HIGO', 'PERA'] },
  { name: 'Espacio', words: ['PLANETA', 'COMETA', 'GALAXIA', 'ORBITA', 'COHETE', 'METEORO', 'NEBULOSA', 'LUNA', 'ESTRELLA', 'SATURNO', 'VENUS', 'MARTE', 'COSMOS', 'ECLIPSE', 'GRAVEDAD', 'ASTRO', 'LUNAR', 'SOLAR'] },
  { name: 'Océano', words: ['BALLENA', 'CORAL', 'TIBURON', 'CALAMAR', 'OLAS', 'MAREA', 'ARRECIFE', 'CONCHA', 'DELFIN', 'OSTRA', 'LANGOSTA', 'ALGAS', 'ISLA', 'ANCLA', 'PUERTO', 'PERLA', 'CANGREJO', 'SAL'] },
  { name: 'El tiempo', words: ['TORMENTA', 'NUBE', 'LLUVIA', 'NIEVE', 'VIENTO', 'SOLEADO', 'NIEBLA', 'TRUENO', 'ESCARCHA', 'GRANIZO', 'BRISA', 'ARCOIRIS', 'RAYO', 'BRUMA', 'CALOR', 'FRIO', 'HUMEDAD', 'RAFAGA'] },
  { name: 'Deportes', words: ['FUTBOL', 'TENIS', 'HOCKEY', 'GOLF', 'RUGBY', 'BOXEO', 'REMO', 'ESQUI', 'CRICKET', 'KARATE', 'CICLISMO', 'BUCEO', 'SURF', 'POLO', 'JUDO', 'RELEVOS', 'ESGRIMA', 'VELA'] },
  { name: 'Cocina', words: ['CUCHARA', 'TENEDOR', 'CUCHILLO', 'PLATO', 'CUENCO', 'HORNO', 'TETERA', 'JARRA', 'BATIDORA', 'CAZO', 'RALLADOR', 'SARTEN', 'TAZA', 'COLADOR', 'DELANTAL', 'PINZAS', 'OLLA', 'VASO'] },
  { name: 'Música', words: ['PIANO', 'GUITARRA', 'VIOLIN', 'FLAUTA', 'CELLO', 'ARPA', 'TROMPETA', 'CORO', 'MELODIA', 'RITMO', 'TEMPO', 'BANJO', 'TUBA', 'OBOE', 'LETRA', 'CANCION', 'BAJO', 'TAMBOR'] },
  { name: 'Viajes', words: ['BILLETE', 'ESTACION', 'TREN', 'AVION', 'HOTEL', 'PLAYA', 'MAPA', 'MALETA', 'CRUCERO', 'VIAJE', 'BRUJULA', 'PUENTE', 'CASTILLO', 'MUSEO', 'VALLE', 'CAMPING', 'RUTA', 'TAXI'] },
  { name: 'Jardín', words: ['TULIPAN', 'HOJA', 'ROSA', 'SEMILLAS', 'PALA', 'SETO', 'VALLA', 'LIRIO', 'ORQUIDEA', 'AMAPOLA', 'TIERRA', 'PATATA', 'BROTE', 'FLOR', 'ABONO', 'PRADO', 'HIEDRA', 'MUSGO'] },
];

const en = {
  /** null: the English themes and filler letters in logic.ts. */
  themes: null as Theme[] | null,
  fill: null as string | null,
  status: (theme: string, found: number, of: number) => `${theme} · ${found}/${of} found`,
  hint: '✷ Hint',
  allFound: (t: string) => `All found in ${t}!`,
};

const es: typeof en = {
  themes: ES_THEMES,
  fill: 'EEEEAAAAOOOIISSRRNNLLDDTTUCMPBGVYQHFZJÑ',
  status: (theme, found, of) => `${theme} · ${found}/${of} encontradas`,
  hint: '✷ Pista',
  allFound: (t) => `¡Todas en ${t}!`,
};

// Chinese
/** Chinese: the English words, with the theme names translated. */
const ZH_NAMES = ['动物', '水果', '太空', '海洋', '天气', '运动', '厨房', '音乐', '旅行', '花园'];

const zh: typeof en = {
  themes: THEMES.map((t, i) => ({ name: ZH_NAMES[i]!, words: t.words })),
  fill: null,
  status: (theme, found, of) => `${theme} · 找到 ${found}/${of}`,
  hint: '✷ 提示',
  allFound: (t) => `${t} 全部找到！`,
};

export const STRINGS = { en, es, zh };
