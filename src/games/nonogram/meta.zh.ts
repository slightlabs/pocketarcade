import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '数织',
  description: '根据数字提示推断哪些格子要填，揭开隐藏的图画。完成图画册里的二十四幅画，从爱心到城堡，解开后自动上色，不用提示可得星。也可以玩每日谜题或随机图案。每道题都能靠逻辑解开。',
  controls: { touch: '点击或沿行列拖动填格；切换到“打叉”标记空格', keyboard: '方向键移动，空格使用工具，1 填格，2 打叉，3 提示' },
  scoreLabel: '分',
  variantsLabel: '大小',
  choices: {
    '5': { label: '5×5', hint: '快速热身' },
    '8': { label: '8×8', hint: '正经谜题' },
    '10': { label: '10×10', hint: '大图案' },
  },
};

export default zh;
