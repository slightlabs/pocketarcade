import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '每日五字母',
  description: '六次机会猜出隐藏的五字母英文单词。每次猜测都会显示哪些字母正确。',
  controls: { touch: '点字母，再点“确定”', keyboard: '输入单词，回车或空格提交，退格删除' },
  scoreLabel: '分',
};

export default zh;
