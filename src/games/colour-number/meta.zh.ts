import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '数字填色',
  description: '选一种颜色，涂满所有对应数字的格子，露出像素画。',
  controls: { touch: '点颜色，再点击或拖过对应数字的格子', keyboard: '数字键选颜色，方向键移动，空格涂色' },
  scoreLabel: '分',
  variantsLabel: '图画',
  choices: {
    small: { label: '小', hint: '10×10，很快涂完' },
    big: { label: '大', hint: '14×14，细节更多' },
  },
};

export default zh;
