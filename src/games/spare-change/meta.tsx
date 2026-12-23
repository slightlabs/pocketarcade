import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'spare-change',
  category: 'brain',
  long: true,
  also: ['kids', 'maths'],
  title: 'Spare Change',
  description: 'Run the till: give each customer the right change, with as few coins as you can. Learn to count up like a shopkeeper. Keep the Corner Shop for twelve days across six shops, with baskets to add up, helpful customers and a till that runs low, earning stars each day, or play the classic till.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap coins to make the change, then Give', keyboard: '1–8 add a coin · 0 takes one back · arrows and Space · Space gives' },
  input: { track: true, noTap: true },
  variants: difficulty('Change from 10 or 20, coins up to 10', 'Prices up to 95, coins up to 50', 'Prices in the hundreds, notes too'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
