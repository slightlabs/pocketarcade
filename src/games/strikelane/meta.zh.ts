import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '全中球道',
  description: '保龄球联赛生涯。拖动球选择站位，再上滑投球：滑得快球速高，末端侧甩能打出弧线。球滑过油区，在干燥的球道上转弯，球瓶互相碰撞倒下。六条油型各异的霓虹球道，每条三轮十格对局，还有专业店升级力量、弧线和准度。自动存档。',
  controls: { touch: '拖动球设定站位；上滑投球，末端侧甩打弧线', keyboard: '左/右站位，上/下弧线，Q/E 瞄准，按住再松开空格投球' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手更温和' },
    normal: { hint: '公平的联赛' },
    hard: { hint: '对手更强' },
  },
};

export default zh;
