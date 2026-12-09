import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un año en una pequeña granja: ara, siembra, riega y cosecha en primavera, verano y otoño. Cultiva nueve cosechas, pon aspersores, despeja más campo y cumple los encargos de cada estación. Se guarda mientras juegas.',
  controls: {
    touch: 'Elige una herramienta y toca el campo; toca los cultivos maduros para cosechar; Dormir termina el día',
    keyboard: 'Flechas para moverte, Espacio usa la herramienta, 1–4 herramientas, Q/E cambian de semilla, 5 tienda, 6 encargos, 7 dormir',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más oro, encargos más pequeños' },
    normal: { hint: 'Un año completo' },
    hard: { hint: 'Menos oro, encargos más grandes' },
  },
};

export default es;
