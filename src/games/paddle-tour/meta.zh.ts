import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '球拍巡回赛',
  description: '一场对阵八位对手的球拍巡回赛，每人一局：宽板新手、铜墙铁壁、速度狂人、旋转教授，最后是冠军。击球时移动球拍可打出弧线，连续回球五次可蓄力扣杀。输一局，巡回赛就结束。',
  controls: { touch: '拖动移动球拍', keyboard: '← → 或 A D 移动' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '宽容的对手' },
    normal: { hint: '电脑每局都更犀利' },
    hard: { hint: '从第一球起就很犀利' },
  },
};

export default zh;
