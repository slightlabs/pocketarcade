import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ember-front',
  category: 'strategy',
  title: 'Ember Front',
  description: 'Pocket tactics: four units, one move a turn. Break the enemy line across eight battles.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a unit, tap where it should go, then tap an enemy to attack',
    keyboard: 'Arrows move the cursor, Space selects, 5 ends the turn, 0 goes back',
  },
  input: { track: true, noTap: true },
  variants: difficulty('A careless commander', 'Thinks a move ahead', 'Thinks two moves ahead'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="20" y="0" width="80" height="80" fill="#231d1a" />
      <rect x="20" y="0" width="80" height="16" fill="#fb923c" opacity="0.12" />
      <rect x="20" y="64" width="80" height="16" fill="#2dd4bf" opacity="0.12" />
      <rect x="52" y="34" width="16" height="12" rx="4" fill="#44403c" />
      <circle cx="44" cy="12" r="8" fill="#9a3412" stroke="#fb923c" strokeWidth="2" />
      <circle cx="76" cy="20" r="8" fill="#9a3412" stroke="#fb923c" strokeWidth="2" />
      <circle cx="36" cy="56" r="8" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2" />
      <circle cx="62" cy="64" r="8" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2" />
      <circle cx="84" cy="46" r="8" fill="#0f766e" stroke="#fbbf24" strokeWidth="2.5" />
      <path d="M84 38L76 26" stroke="#fde68a" strokeWidth="2" />
      <circle cx="76" cy="20" r="11" fill="none" stroke="#f87171" strokeWidth="2" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Táctica de bolsillo: cuatro unidades, un movimiento por turno. Rompe la línea enemiga en ocho batallas.',
      controls: {
        touch: 'Toca una unidad, toca adónde debe ir y luego toca un enemigo para atacar',
        keyboard: 'Flechas mueven el cursor, Espacio elige, 5 termina el turno, 0 vuelve atrás',
      },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Un comandante despistado' },
        normal: { hint: 'Piensa una jugada por delante' },
        hard: { hint: 'Piensa dos jugadas por delante' },
      },
    },
  },
};

export default meta;
