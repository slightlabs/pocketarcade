import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '风暴要塞',
  description: '即时分路对战战役。两座城堡隔着三条路对峙，金币源源流入；把步兵、弓手、长矛兵、骑士、法师、牧师和攻城锤派到需要的路上。长矛克骑士，骑士冲垮弓手，法师驱散人群，攻城锤无视一切直砸城墙。召唤箭雨，在四个地区二十四场战斗中赢取星星，战间升级军队。自动存档。',
  controls: { touch: '点兵种卡，再点一条路派出；准星卡会在你点的位置降下箭雨', keyboard: '左/右选卡，上/下选路，空格派出' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '敌方国库增长更慢' },
    normal: { hint: '公平的战争' },
    hard: { hint: '敌人更富更强' },
  },
};

export default zh;
