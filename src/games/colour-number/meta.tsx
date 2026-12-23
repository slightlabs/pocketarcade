import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'colour-number',
  category: 'kids',
  title: 'Colour by Number',
  description: 'Pick a colour, then paint every cell with its number to reveal a pixel picture.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap a colour, then tap or drag over the cells with its number', keyboard: 'Number keys pick a colour, arrows move, Space paints' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Picture',
    default: 'small',
    choices: [
      { id: 'small', label: 'Small', hint: '10×10, a quick paint' },
      { id: 'big', label: 'Big', hint: '14×14, more detail' },
    ],
  },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
