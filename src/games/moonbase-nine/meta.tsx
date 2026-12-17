import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'moonbase-nine',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Moonbase Nine',
  description: 'Settle a patch of the Moon with one building a day. Balance power, ice, food and crew, use the ground you are given, and reach your goals between dust storms and meteors.',
  width: 360,
  height: 640,
  controls: { touch: 'Pick a building and tap the ground; tap a building to switch it off; Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0b0f22" />
      <g fill="#fff"><circle cx="14" cy="12" r="1.5" /><circle cx="52" cy="8" r="1.5" /><circle cx="74" cy="20" r="1.5" /><circle cx="34" cy="24" r="1" /></g>
      <circle cx="98" cy="18" r="11" fill="#3b82f6" />
      <path d="M90 14q8-6 12 0t-4 8-8-8z" fill="#22c55e" />
      <path d="M0 56q30-8 60-2t60-2v28H0z" fill="#8e94a8" />
      <path d="M40 58a19 19 0 0 1 38 0z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.5" />
      <g fill="#fbbf24"><rect x="48" y="49" width="5" height="5" /><rect x="57" y="49" width="5" height="5" /><rect x="66" y="49" width="5" height="5" /></g>
      <path d="M8 40h24v13H8z" fill="#1d4ed8" stroke="#e2e8f0" strokeWidth="2" />
      <path d="M16 40v13M24 40v13M20 53v8" stroke="#93c5fd" strokeWidth="1.5" />
      <path d="M88 62l10-24 10 24" stroke="#e2e8f0" strokeWidth="3" fill="none" />
      <path d="M98 44v22" stroke="#67e8f9" strokeWidth="3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
