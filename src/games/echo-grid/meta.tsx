import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'echo-grid',
  category: 'brain',
  long: true,
  title: 'Echo Grid',
  description: 'Watch a path light up, then tap it back from memory. One step longer every round. Chart the stars through fifteen Star Charts with backwards rounds, mirror rounds and red decoy flashes to ignore, earning stars for few slips, or play Classic to see how far you go.',
  width: 400,
  height: 640,
  controls: { touch: 'Watch, then tap the squares in the same order', keyboard: 'Arrows move · Space taps a square' },
  input: { track: true, noTap: true },
  variants: difficulty('3×3 grid, slower paths', '4×4 grid', 'Faster, and every third round backwards'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {Array.from({ length: 16 }, (_, i) => (
        <rect
          key={i}
          x={34 + (i % 4) * 14}
          y={12 + Math.floor(i / 4) * 14}
          width="12"
          height="12"
          rx="2.5"
          fill={[1, 6, 11].includes(i) ? C.cyan : i === 14 ? '#5eead4' : C.panel}
        />
      ))}
      {[0, 1, 2, 3].map((k) => (
        <circle key={k} cx={48 + k * 8} cy="74" r="2" fill={k < 3 ? C.cyan : '#2a3757'} />
      ))}
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
