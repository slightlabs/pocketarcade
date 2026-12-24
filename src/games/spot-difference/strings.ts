import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: 'Find 3 differences', normal: 'Find 5 differences', hard: 'Find 7 differences' })[l],
  found: (f: number, all: number) => `${f} of ${all} found`,
  allFound: 'All found!',
  hint: 'Hint',
  title: 'Spot the Difference',
  walk: (s: number, n: number) => `⭐ Picture Walk · ${s}/${n}`,
  walkHint: 'Twelve scenes in four places, with trickier changes',
  quick: '▶ Quick game',
  quickHint: 'One picture at your chosen level',
  walkTitle: 'Picture Walk',
  walkStatus: (s: number) => `Picture Walk ★ ${s}`,
  places: { meadow: 'Meadow', beach: 'Beach', night: 'Night sky', snow: 'Snowy hills' },
  scene: (n: number, par: number) => `Scene ${n} · par ${par}s`,
  cleared: 'Scene complete!',
  summary: (t: string, wrong: number, hints: number) => `${t} · ${wrong} slip${wrong === 1 ? '' : 's'} · ${hints} hint${hints === 1 ? '' : 's'}`,
  next: '▶ Next scene',
  again: '↻ Play again',
  map: '☰ Walk',
  back: '‹ Back',
  share: (l: Difficulty, secs: number, wrong: number) =>
    `Spot the Difference: all ${{ easy: 3, normal: 5, hard: 7 }[l]} in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${wrong ? ` (${wrong} wrong tap${wrong === 1 ? '' : 's'})` : ''}`,
};

const es: typeof en = {
  status: (l) => ({ easy: 'Encuentra 3 diferencias', normal: 'Encuentra 5 diferencias', hard: 'Encuentra 7 diferencias' })[l],
  found: (f, all) => `${f} de ${all}`,
  allFound: '¡Todas!',
  hint: 'Pista',
  title: 'Las diferencias',
  walk: (s, n) => `⭐ Paseo de dibujos · ${s}/${n}`,
  walkHint: 'Doce escenas en cuatro lugares, con cambios más difíciles',
  quick: '▶ Partida rápida',
  quickHint: 'Un dibujo en tu nivel',
  walkTitle: 'Paseo de dibujos',
  walkStatus: (s) => `Paseo ★ ${s}`,
  places: { meadow: 'Prado', beach: 'Playa', night: 'Cielo nocturno', snow: 'Colinas nevadas' },
  scene: (n, par) => `Escena ${n} · par ${par}s`,
  cleared: '¡Escena completada!',
  summary: (t, wrong, hints) => `${t} · ${wrong} fallo${wrong === 1 ? '' : 's'} · ${hints} pista${hints === 1 ? '' : 's'}`,
  next: '▶ Siguiente escena',
  again: '↻ Otra vez',
  map: '☰ Paseo',
  back: '‹ Volver',
  share: (l, secs, wrong) =>
    `Las diferencias: las ${{ easy: 3, normal: 5, hard: 7 }[l]} en ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${wrong ? ` (${wrong} fallo${wrong === 1 ? '' : 's'})` : ''}`,
};

// Chinese
const zh: typeof en = {
  status: (l) => ({ easy: '找出 3 处不同', normal: '找出 5 处不同', hard: '找出 7 处不同' })[l],
  found: (f, all) => `找到 ${f}/${all}`,
  allFound: '全部找到！',
  hint: '提示',
  title: '找不同',
  walk: (s, n) => `⭐ 图画漫步 · ${s}/${n}`,
  walkHint: '四个地方的十二个场景，变化越来越巧妙',
  quick: '▶ 快速游戏',
  quickHint: '按你选的难度玩一张图',
  walkTitle: '图画漫步',
  walkStatus: (s) => `图画漫步 ★ ${s}`,
  places: { meadow: '草地', beach: '海滩', night: '夜空', snow: '雪山' },
  scene: (n, par) => `场景 ${n} · 标准 ${par} 秒`,
  cleared: '场景完成！',
  summary: (t, wrong, hints) => `${t} · 点错 ${wrong} 次 · 提示 ${hints} 次`,
  next: '▶ 下一个场景',
  again: '↻ 再玩一次',
  map: '☰ 路线',
  back: '‹ 返回',
  share: (l, secs, wrong) =>
    `找不同：${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} 找到全部 ${{ easy: 3, normal: 5, hard: 7 }[l]} 处${wrong ? `（点错 ${wrong} 次）` : ''}`,
};

export const STRINGS = { en, es, zh };
