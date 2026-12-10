import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'kiteline',
  category: 'arcade',
  long: true,
  title: 'Kiteline',
  description: 'Fly a kite on a real tether through twelve windy days. The kite rides on lift and drag from the wind, so you work the line: pull down to reel in and gain airspeed when the wind drops, hold still to lock the spool, and let go so the line runs out when a gust would snap it. Drag sideways to steer the kite through ribbons while birds cross the sky. Each day lasts two minutes, from a calm meadow to a storm front. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Touch and hold to lock the line, pull down to reel in, drag sideways to steer; let go to give line',
    keyboard: 'Down or Space reels in, Up locks the line, Left and Right steer; release to give line',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#7dd3fc" />
      <path d="M0 70q30-10 60 0t60 0v10H0z" fill="#4ade80" />
      <path d="M12 68Q50 60 80 22" stroke="#334155" strokeWidth="1" fill="none" />
      <path d="M80 10l9 12-9 13-9-13z" fill="#ef4444" />
      <path d="M80 35q-6 8 2 14t-2 14" stroke="#ef4444" strokeWidth="1.5" fill="none" />
      <path d="M96 16l7-4 7 4M30 24l5-3 5 3" stroke="#1f2937" strokeWidth="1.5" fill="none" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
