import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'loomwork',
  category: 'puzzle',
  long: true,
  title: 'Loomwork',
  description: 'Weave a pattern by working out its draft. Each warp thread runs through one shaft, and each row of weft lifts some shafts. Where a lifted warp crosses the weft its colour shows; elsewhere the weft shows. Mark the lifts, the threading or both until your cloth matches the pattern. Twenty-five cloths: plain weave, twills, colour-and-weave checks and houndstooth, then whole drafts where any answer that weaves the same cloth counts. Tips cost a star. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap the boxes on the right to lift shafts for each row, or the top grid to thread a warp; drag to mark several',
    keyboard: 'Arrows move, Space marks, E or Q switch between threading and lifts, 1 tip, 0 clear',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#2b1d14" />
      {Array.from({ length: 48 }, (_, i) => {
        const c = i % 8;
        const r = Math.floor(i / 8);
        const up = (c + r) % 4 < 2;
        return <rect key={i} x={20 + c * 10} y={10 + r * 10} width={up ? 6 : 10} height={up ? 10 : 6} transform={up ? 'translate(2 0)' : 'translate(0 2)'} fill={up ? '#b91c1c' : '#f5ecd7'} />;
      })}
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
