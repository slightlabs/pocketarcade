import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '织机谜题',
  description: '推算织图来织出花纹。每根经线穿过一个综框，每行纬线提起若干综框。提起的经线压过纬线时显出经线颜色，其他地方显出纬线颜色。标出提综、穿综或两者，直到织物与花纹一致。二十五块布：平纹、斜纹、色织格和千鸟格，最后是完整织图，只要织出同样的布都算对。提示扣一颗星。自动存档。',
  controls: { touch: '点右侧方格设置每行提综，或点上方网格穿综；拖动可连续标记', keyboard: '方向键移动，空格标记，E 或 Q 在穿综与提综间切换，1 提示，0 清空' },
  scoreLabel: '分',
};

export default zh;
