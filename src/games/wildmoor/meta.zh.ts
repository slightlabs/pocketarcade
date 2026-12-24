import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '荒野保护区',
  description: '经营野生动物保护区三年。铺路，建草地、稀树草原、极地和丛林栖息地，领养十二种动物，让游客吃好、歇好、玩得开心，达成每年的目标。边玩边存档。',
  controls: { touch: '在下方选工具，点击或拖动地图；点栖息地领养动物', keyboard: '方向键移动光标，空格建造，Q 和 E 换工具' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '资金更多，游客更多' },
    normal: { hint: '标准保护区' },
    hard: { hint: '预算更紧，游客更少' },
  },
};

export default zh;
