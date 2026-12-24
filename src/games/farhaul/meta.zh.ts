import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '远途商旅',
  description: '太空贸易生涯：十个星系，120 天。在产粮地买粮，卖到需要的地方，追踪新闻里的短缺，承接运输合同，应对海盗、残骸和巡逻队。升级货舱、引擎、火炮和护盾，最后带着身家退休。自动存档。',
  controls: { touch: '点标签、货物和按钮；在地图上点一颗星，再点“跃迁”', keyboard: '方向键在按钮间移动，空格按下' },
  scoreLabel: '信用点',
  choices: {
    easy: { hint: '启动资金更多，海盗更少' },
    normal: { hint: '公平的市场' },
    hard: { hint: '利润微薄，海盗更多' },
  },
};

export default zh;
