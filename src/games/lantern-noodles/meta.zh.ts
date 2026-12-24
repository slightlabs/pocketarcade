import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '灯笼面摊',
  description: '经营夜市面摊 24 个夜晚。煮面，舀味噌、清汤或辣汤，加配料，蒸饺子，倒茶，在客人失去耐心前上菜。夜间可升级面摊。边玩边存档。',
  controls: { touch: '点锅、汤底和配料来烹饪；点碗再点客人上菜', keyboard: '方向键在工位间移动，空格点击' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '客人有耐心，目标更小' },
    normal: { hint: '完整一季' },
    hard: { hint: '客人着急，目标更大' },
  },
};

export default zh;
