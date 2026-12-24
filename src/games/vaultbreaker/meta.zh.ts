import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '保险库密码',
  description: '破解保险库的密码。每次猜测都会告诉你有几个符号位置正确、几个位置错误，转盘还会显示剩余的可能密码数。三十关加无尽模式。',
  controls: { touch: '点符号填入密码，再点“尝试”', keyboard: '1–7 符号，方向键和空格' },
  scoreLabel: '分',
};

export default zh;
