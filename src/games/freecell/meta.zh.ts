import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '空当接龙',
  description: '所有牌都翻开：利用空当把四种花色从 A 到 K 归位。几乎每一局都能赢。',
  controls: { touch: '点一张或一串牌移动，或拖动它', keyboard: '方向键选空当或列，空格移动，下键放入空当，上键撤销' },
  scoreLabel: '分',
  variantsLabel: '空当',
  choices: {
    '4': { label: '4 个空当', hint: '经典' },
    '3': { label: '3 个空当', hint: '更难' },
    '2': { label: '2 个空当', hint: '专家级' },
  },
};

export default zh;
