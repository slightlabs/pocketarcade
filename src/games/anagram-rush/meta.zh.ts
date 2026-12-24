import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '拼词冲刺',
  description: '用六个字母拼出尽可能多的英文单词。找到一个六字母单词即可进入下一轮。',
  controls: { touch: '点字母，再点“确定”；“打乱”重新排列', keyboard: '输入单词，回车或空格得分，退格删除，0 打乱，1 下一轮' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '每轮 2:30' },
    normal: { hint: '每轮 2:00' },
    hard: { hint: '每轮 1:30' },
  },
};

export default zh;
