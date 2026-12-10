import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Haz rebotar la bola y rompe todos los ladrillos en treinta niveles y cinco mundos, del cielo nocturno a una fortaleza de acero. Los ladrillos duros se agrietan antes de romperse, el acero nunca cede y las bombas hacen estallar a sus vecinos. Atrapa mejoras para una pala ancha, varias bolas, cámara lenta, una bola de fuego que lo atraviesa todo o una vida extra, y gana una vida cada cinco niveles.',
  controls: { touch: 'Arrastra para mover · toca para lanzar', keyboard: '← → para moverte · Espacio para lanzar' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '5 vidas, pala más ancha, bola más lenta' },
    normal: { hint: '3 vidas' },
    hard: { hint: '2 vidas, pala estrecha, bola más rápida' },
  },
};

export default es;
