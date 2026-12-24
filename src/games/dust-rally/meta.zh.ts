import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '扬尘拉力赛',
  description: '八场拉力锦标赛，对阵五位对手。在草地、沙漠、雪地和秋林赛道上漂移，用氮气加速，用奖金升级赛车。赛间自动存档。',
  controls: { touch: '按住屏幕中央的左侧或右侧转向（越靠外转得越急）；按住“氮气”加速', keyboard: '左右转向，下键刹车，按住空格用氮气；车库里用方向键和空格' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手更慢' },
    normal: { hint: '真正的较量' },
    hard: { hint: '对手更快' },
  },
};

export default zh;
