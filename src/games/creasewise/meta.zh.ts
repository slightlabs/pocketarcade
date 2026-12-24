import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '折纸推演',
  description: '折叠一张印花纸，直到从上面看与图案一致。从边缘拖过折痕，那部分就会翻过来露出背面，每一折都会叠放、镜像并遮住符号。纸很薄，能看到另一面的图案。三十张纸，从两格纸条到六乘六谜题，各有标准步数，可撤销、重置，卡住时有提示。自动存档。',
  controls: { touch: '从一格拖过折痕，把那一侧的纸全部折过来', keyboard: '方向键移动光标；空格加方向键折叠；Q 撤销，E 提示' },
  scoreLabel: '分',
};

export default zh;
