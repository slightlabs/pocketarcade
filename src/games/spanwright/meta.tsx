import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'spanwright',
  category: 'puzzle',
  long: true,
  title: 'Spanwright',
  description: 'Build bridges from road, wood and steel, then send a car, truck or bus across. Beams flex and snap under real physics. Twenty gaps over three regions, with stars for coming in under budget. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag from a joint to lay a beam (or tap two points); pick materials below; Test to send the vehicle',
    keyboard: 'Arrow keys move the cursor, Space picks and builds, Q switches material, E tests',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Stronger beams', 'Standard beams', 'Weaker beams'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#7dd3fc" />
      <rect y="62" width="120" height="18" fill="#0284c7" />
      <path d="M0 38h22l6 42H0z" fill="#4d7c0f" />
      <path d="M120 38H98l-6 42h28z" fill="#4d7c0f" />
      <path d="M22 38h76" stroke="#1f2937" strokeWidth="4" />
      <path d="M22 38l13 14 12-14 13 14 13-14 12 14 13-14M35 52h25M60 52h25" stroke="#b45309" strokeWidth="2.5" fill="none" />
      <circle cx="22" cy="38" r="3" fill="#ef4444" />
      <circle cx="98" cy="38" r="3" fill="#ef4444" />
      <rect x="44" y="28" width="18" height="7" rx="2" fill="#dc2626" />
      <rect x="47" y="24" width="10" height="5" rx="2" fill="#dc2626" />
      <circle cx="48" cy="36" r="2.5" fill="#111827" />
      <circle cx="58" cy="36" r="2.5" fill="#111827" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
