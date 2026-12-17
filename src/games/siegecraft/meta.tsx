import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'siegecraft',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Siegecraft',
  description: 'Plan a siege day by day. Feed the camp, build rams and slings, dig under the walls, guard against raids, and decide when to storm, all before the relief army comes over the hill.',
  width: 360,
  height: 640,
  controls: { touch: 'Press − and + to set men to work, build, aim, then Next day or Storm', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#93c5fd" />
      <path d="M0 62h120v18H0z" fill="#4d7c3a" />
      <g stroke="#4b443b" strokeWidth="1.5"><path d="M52 34h46v30H52z" fill="#a39b8e" /><path d="M88 16h24v48H88z" fill="#978e81" /><path d="M52 34v-6h7v6M66 34v-6h7v6M88 16v-6h6v6M97 16v-6h6v6M106 16v-6h6v6" fill="#a39b8e" /></g>
      <path d="M62 64V50q6-7 12 0v14z" fill="#5b3a1e" />
      <path d="M8 64h26M12 64l10-16 8 16M22 48L40 30M22 48l-9 6" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="48" cy="18" r="5" fill="#57534e" />
      <path d="M100 10V2l10 3-10 3" fill="#dc2626" stroke="#44403c" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
