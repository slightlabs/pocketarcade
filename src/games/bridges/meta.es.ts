import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Puentes',
  description: 'Une todas las islas con puentes rectos: cada una necesita tantos como su número, como mucho dos por pareja y sin cruzarse.',
  controls: { touch: 'Arrastra desde una isla hacia su vecina (o toca entre ambas) para añadir un puente; otra vez para dos, otra para quitar', keyboard: 'Flechas eligen isla; Espacio y luego una flecha añade un puente; 0 pista' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Mar de 7×7, unas 9 islas' }, normal: { hint: 'Mar de 9×9, unas 16 islas' }, hard: { hint: 'Mar de 11×11, unas 21 islas' } },
};

export default es;
