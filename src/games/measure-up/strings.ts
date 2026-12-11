const en = {
  title: 'MEASURE UP',
  tagline: 'Cut it, pour it, weigh it. Just right!',
  tips: {
    0: 'Read the scale and make exactly the amount asked. Drag the marker, or use the buttons, then tap Done.',
    3: 'Not every mark has a number now. Count on from the number before.',
    6: 'Some ribbons don’t start at 0. Think about how long they are from end to end.',
    9: 'The numbers go up in tens. Half way between two marks is 5.',
    15: 'Look carefully: how much is each small mark worth?',
    21: 'Now the scale goes up to 1000.',
  } as Record<number, string>,
  ask: { ribbon: 'Cut a ribbon', jug: 'Pour the juice to', scales: 'Weigh out', heat: 'Heat the water to' },
  done: 'Done',
  more: 'A bit more than that',
  less: 'A bit less than that',
};
const es: typeof en = {
  title: 'MEASURE UP',
  tagline: 'Corta, vierte y pesa. ¡Justo!',
  tips: {
    0: 'Lee la escala y prepara justo lo que se pide. Arrastra el marcador o usa los botones y toca Listo.',
    3: 'Ahora no todas las marcas tienen número. Cuenta desde el número anterior.',
    6: 'Algunas cintas no empiezan en 0. Piensa cuánto miden de punta a punta.',
    9: 'Los números van de diez en diez. A mitad entre dos marcas hay 5.',
    15: 'Fíjate bien: ¿cuánto vale cada marca pequeña?',
    21: 'Ahora la escala llega a 1000.',
  },
  ask: { ribbon: 'Corta una cinta de', jug: 'Sirve zumo hasta', scales: 'Pesa', heat: 'Calienta el agua a' },
  done: 'Listo',
  more: 'Un poco más',
  less: 'Un poco menos',
};
export const STRINGS = { en, es };
