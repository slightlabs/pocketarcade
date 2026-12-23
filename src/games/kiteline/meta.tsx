import type { GameMeta } from '../../registry/kit';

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
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
