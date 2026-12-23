import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'stormhold',
  category: 'strategy',
  long: true,
  title: 'Stormhold',
  description: 'A real-time lane battle campaign. Two castles face each other across three lanes. Gold flows in; send footmen, archers, spearmen, knights, mages, clerics and rams down the lanes where they are needed. Spears beat knights, knights ride down archers, mages scatter crowds, and rams ignore everyone to smash the walls. Call arrow volleys, win stars over twenty-four battles in four regions, and upgrade your army between fights. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a unit card, then tap a lane to send it; the target card rains arrows where you tap',
    keyboard: 'Left/right pick a card, up/down pick a lane, Space sends it',
  },
  input: { track: true, noTap: true },
  variants: difficulty('A slower enemy treasury', 'A fair war', 'A richer, tougher enemy'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
