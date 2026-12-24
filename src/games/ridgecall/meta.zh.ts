import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '山脊信号',
  description: '把无线电信号从电台传到真实山丘间的每个村庄。天线塔只有在范围内、且塔尖连线不被地面挡住时才能连通，所以山脊或上面的森林会切断信号，水面则不会。在地图上按住可预览覆盖范围，松手建塔。村庄只接收、不转发。草地、海岸、高地、老林和高峰共三十张地图，达到标准得三星。自动存档。',
  controls: { touch: '在地图上按住查看覆盖范围，松手建塔；点天线塔可拆除', keyboard: '方向键移动，空格建造或拆除，0 或退格撤销，1 提示，2 清空，Q 地图' },
  scoreLabel: '分',
};

export default zh;
