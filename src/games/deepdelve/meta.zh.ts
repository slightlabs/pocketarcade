import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '深渊探险',
  description: '火把照亮的地牢冒险：一路打下十五层，挑选遗物，击败三名守护者。进度自动保存。',
  controls: { touch: '滑动、用方向按钮，或点英雄旁边来移动和攻击。点药水回血', keyboard: '方向键移动和攻击，空格等待一回合，Q 喝药水，1–3 选遗物' },
  scoreLabel: '分',
  variantsLabel: '英雄',
  choices: {
    warrior: { label: '战士', hint: '生命和防御最高' },
    rogue: { label: '盗贼', hint: '暴击和额外金币' },
    seer: { label: '先知', hint: '视野更远，药水更强' },
  },
};

export default zh;
