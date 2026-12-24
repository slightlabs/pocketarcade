import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '钟楼变奏',
  description: '敲响一座钟楼的变换。每次变换交换相邻的钟，每口钟最多移动一位，就像真正的敲钟一样。用尽量少的变换从顺序排列敲到指定排列，比如皇后式、交错式或倒序式。后面的钟曲要求高音钟留在最前，或每次都要移动。聆听每一行钟声，看钟的轨迹在图表上延展。四到八口钟共二十四首，各有精确的标准步数。自动存档。',
  controls: { touch: '点两口钟之间交换它们，再点“敲钟”；“撤销”退一步，“提示”给出好变换', keyboard: '数字键选一对（1 是第一和第二口钟），方向键选择，上/下标记，空格敲钟，0 撤销，E 提示，Q 选曲' },
  scoreLabel: '分',
};

export default zh;
