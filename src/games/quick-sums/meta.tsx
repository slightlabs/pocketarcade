import { C, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'quick-sums',
  category: 'brain',
  title: 'Quick Sums',
  description: 'Sixty seconds of mental maths: times tables, mixed sums or fractions. Keep the streak going.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap the number pad (answers check themselves) or one of four answers', keyboard: 'Type the answer · Backspace fixes a digit · 1–4 for fractions' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Practice',
    default: 'mixed',
    choices: [
      { id: 'tables', label: 'Tables', hint: 'Times tables and their division facts' },
      { id: 'mixed', label: 'Mixed', hint: '+ − × ÷, harder as you go' },
      { id: 'fractions', label: 'Fractions', hint: 'Simplify, add and take parts of numbers' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="14" y="8" width="70" height="5" rx="2.5" fill={C.panel} />
      <rect x="14" y="8" width="46" height="5" rx="2.5" fill={C.cyan} />
      <text x="104" y="14" textAnchor="end" fontSize="8" fontWeight="700" fill={C.text} fontFamily="monospace">42s</text>
      <text x="48" y="40" textAnchor="middle" fontSize="16" fontWeight="800" fill={C.text} fontFamily="monospace">7×8=</text>
      <rect x="76" y="26" width="30" height="20" rx="4" fill="#101c3a" />
      <text x="91" y="41" textAnchor="middle" fontSize="14" fontWeight="800" fill={C.amber} fontFamily="monospace">56</text>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={24 + (i % 3) * 25} y={53 + Math.floor(i / 3) * 12} width="22" height="10" rx="2" fill={C.panel} />
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Sesenta segundos de cálculo mental: tablas, cuentas variadas o fracciones. Mantén la racha.',
      controls: { touch: 'Toca el teclado numérico (la respuesta se comprueba sola) o una de las cuatro respuestas', keyboard: 'Escribe la respuesta · Retroceso corrige un dígito · 1–4 en fracciones' },
      scoreLabel: 'puntos',
      variantsLabel: 'Práctica',
      choices: {
        tables: { label: 'Tablas', hint: 'Tablas de multiplicar y sus divisiones' },
        mixed: { label: 'Mixto', hint: '+ − × ÷, cada vez más difícil' },
        fractions: { label: 'Fracciones', hint: 'Simplifica, suma y calcula partes de números' },
      },
    },
  },
};

export default meta;
