import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '找零小店',
  description: '当一回收银员：用尽量少的硬币给每位顾客找对钱，学会像店主那样往上数。街角小店营业十二天，走遍六家店，有要加总的购物篮、热心的顾客和零钱不足的收银机，每天可得星星；也可以玩经典收银。',
  controls: { touch: '点硬币凑零钱，再点“找零”', keyboard: '1–8 加硬币 · 0 拿回一枚 · 方向键和空格 · 空格找零' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '从 10 或 20 找零，硬币最大 10' },
    normal: { hint: '价格最高 95，硬币最大 50' },
    hard: { hint: '价格上百，还有纸币' },
  },
};

export default zh;
