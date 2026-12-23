import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dominoes',
  category: 'board',
  also: ['versus'],
  title: 'Dominoes',
  description: 'Match tiles to the open ends, draw from the boneyard when stuck and go out first. First to 100 points wins.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap a ringed tile; if it fits both ends, pick Left or Right; Draw or Pass when stuck', keyboard: 'Arrows pick a tile, Space plays it, 1/2 choose the end, Space draws or passes' },
  input: { track: true, noTap: true },
  variants: opponent('Plays any tile that fits', 'Dumps its heaviest tiles', 'Remembers what you lack and blocks you'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
