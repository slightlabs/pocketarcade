import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '甲虫编程',
  description: '和一只饿肚子的甲虫一起学编程。把积木拼成程序，按下“运行”，看它走到每片叶子。四十关教你步骤、循环、判断和自制积木，还能为朋友设计关卡。适合 7 岁以上。',
  controls: { touch: '点积木添加，点程序移动光标，再点“运行”', keyboard: '1–7 添加积木，Q 和 E 移动光标，退格键删除，方向键和空格按按钮' },
  scoreLabel: '分',
};

export default zh;
