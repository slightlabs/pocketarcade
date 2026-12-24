import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '拆字毛衣',
  description: '一个可以拆开的文字谜题。在针织网格里找出同一主题的隐藏英文单词；每找到一个就会拆掉，上面的字母随之落下。用完所有字母即获胜。六十关，每天还有一道新谜题（单词为英文）。',
  controls: { touch: '划过相邻字母拼出单词', keyboard: '输入单词后按回车；1 提示，2 撤销，3 重来，0 地图' },
  scoreLabel: '分',
};

export default zh;
