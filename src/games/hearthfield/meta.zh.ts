import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '炉边农场',
  description: '小农场的一年：春夏秋三季耕地、播种、浇水、收获。种九种作物，装洒水器，开垦更多田地，完成每季的订单。边玩边存档。',
  controls: { touch: '选工具再点田地；点成熟作物收获；“睡觉”结束一天', keyboard: '方向键移动，空格使用工具，1–4 工具，Q/E 换种子，5 商店，6 订单，7 睡觉' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '金币更多，订单更小' },
    normal: { hint: '完整的一年' },
    hard: { hint: '金币更少，订单更大' },
  },
};

export default zh;
