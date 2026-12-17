import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'fever-map',
  category: 'strategy',
  long: true,
  title: 'Fever Map',
  description: 'An outbreak is loose on a map of towns. Place clinics, close the right roads, run vaccine drives and fund the labs, with never quite enough money to do it all at once.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a town, then Clinic or Vaccinate; tap a road’s dot to close it; Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#48614f" />
      <path d="M24 22L60 42 94 20M60 42L38 66M60 42l34 22" stroke="#e7d9b4" strokeWidth="5" fill="none" />
      <g fill="#e2e8f0" stroke="#0f172a" strokeWidth="2"><circle cx="24" cy="22" r="12" /><circle cx="94" cy="20" r="11" /><circle cx="60" cy="42" r="15" /><circle cx="38" cy="66" r="10" /><circle cx="94" cy="64" r="12" /></g>
      <g fill="none" strokeWidth="5"><circle cx="60" cy="42" r="10" stroke="#dc2626" /><path d="M24 14a8 8 0 0 1 8 8" stroke="#dc2626" /><circle cx="94" cy="64" r="7" stroke="#16a34a" /></g>
      <circle cx="77" cy="31" r="6" fill="#b91c1c" stroke="#fff" />
      <path d="M74 31h6M86 12h16M94 4v16" stroke="#fff" strokeWidth="2.5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
