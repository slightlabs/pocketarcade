import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cragspire',
  category: 'arcade',
  long: true,
  title: 'Cragspire',
  description: 'Climb an 800-metre spire, ledge by ledge, through foothills, frost caves, a storm-lashed ridge and an ember crown. Dodge spikes, bats and fire vents, ride out the wind, and light campfires to save your climb; trade gems for double jump, dash, glide and extra hearts.',
  width: 360,
  height: 640,
  controls: {
    touch: '◀ ▶ to move, Jump to jump (hold to jump higher or glide), Dash once you have it',
    keyboard: 'Arrow keys move, Up or Space jumps, Down dashes, E opens the campfire trader',
  },
  input: { track: true, noTap: true, pad: { move: true, action: 'Jump', action2: 'Dash' } },
  variants: difficulty('Wider ledges, fewer hazards', 'The honest climb', 'Narrow ledges, more hazards'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
