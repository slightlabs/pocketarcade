import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  act,
  buy,
  buySeeds,
  canUpgrade,
  COLS,
  createFarm,
  cropById,
  CROPS,
  endDay,
  ripe,
  ROWS,
  score,
  stage,
  upgradeCost,
  type Farm,
  type Tool,
  type Upgrade,
} from './logic';

export const W = 360;
export const H = 640;
const TS = 50;
const GX = (W - COLS * TS) / 2;
const GY = 120;
const TOOLS: Tool[] = ['hoe', 'can', 'seed', 'sprinkler'];
const GRASS = ['#78c850', '#5fb342', '#c7a248'];
const LEAF = ['#4ade80', '#22c55e', '#d97706'];
const STYLE: Record<string, 'root' | 'bush' | 'tall' | 'gourd'> = {
  turnip: 'root',
  potato: 'root',
  yam: 'root',
  berry: 'bush',
  tomato: 'bush',
  corn: 'tall',
  grape: 'tall',
  melon: 'gourd',
  pumpkin: 'gourd',
};

interface Btn { x: number; y: number; w: number; h: number; label: string; sub?: string; on: () => void; off?: boolean; col?: string }

export default function createHearthfield(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `hearthfield:save:${diff()}`;
  let f: Farm = createFarm(Date.now(), diff());
  const restored = new Set<string>();
  let tool: Tool = 'hoe';
  let seedId = 'turnip';
  let panel: 'none' | 'shop' | 'board' | 'night' = 'none';
  let night: { day: number; gold: number; seasonEnd: boolean; season: number } | null = null;
  let cursor = { c: 0, r: 0 };
  let focus = 0;
  let btns: Btn[] = [];
  let time = 0;
  let toast = { text: '', t: 0 };
  let fx: { x: number; y: number; vx: number; vy: number; life: number; col: string; text?: string }[] = [];
  let rain: { x: number; y: number }[] = [];
  let ended = false;
  let lastStatus = '';
  let fade = 0;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const say = (text: string, t = 1.8) => text && (toast = { text, t });
  const save = () => writeJSON(key(), f.over ? null : f);
  const status = () => {
    ctx.onScore(score(f));
    const st = S.status(S.seasons[Math.min(2, f.season)]!, f.day + 1, f.gold);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const ownedSeeds = () => CROPS.filter((c) => (f.seeds[c.id] ?? 0) > 0).map((c) => c.id);
  const pickSeed = () => {
    const own = ownedSeeds();
    if (!own.includes(seedId)) seedId = own[0] ?? CROPS.find((c) => c.season === f.season)!.id;
  };

  const puff = (x: number, y: number, col: string, n: number, up = 60) => {
    for (let k = 0; k < (rm() ? 2 : n); k++) fx.push({ x, y, vx: (Math.random() - 0.5) * 80, vy: -Math.random() * up, life: 0, col });
  };

  const tap = (c: number, r: number) => {
    const res = act(f, c, r, tool, seedId);
    const x = GX + c * TS + TS / 2;
    const y = GY + r * TS + TS / 2;
    if (!res.ok) {
      if (res.why) say(S.why[res.why] ?? '', 1.4);
      beep(snd(), 150, 60, 'square', 0.02);
      return;
    }
    if (res.what === 'till') {
      puff(x, y, '#78350f', 8);
      beep(snd(), 120, 60, 'triangle', 0.04);
    } else if (res.what === 'water') {
      puff(x, y, '#7dd3fc', 10, 90);
      beep(snd(), 700, 70, 'sine', 0.03);
    } else if (res.what === 'plant') {
      puff(x, y, '#a3e635', 4);
      beep(snd(), 500, 50, 'triangle', 0.03);
      pickSeed();
    } else if (res.what === 'harvest') {
      fx.push({ x, y: y - 10, vx: 0, vy: -30, life: 0, col: '#fde047', text: `+${res.gold}` });
      puff(x, y, '#fde047', 6, 80);
      beep(snd(), 880, 70, 'triangle', 0.04);
      haptic(ctx.settings.vibration, 10);
    } else {
      puff(x, y, '#a8a29e', 6);
      beep(snd(), 300, 50, 'triangle', 0.03);
    }
    save();
  };

  const sleep = () => {
    const day = f.day + 1;
    const season = f.season;
    const res = endDay(f);
    night = { day, gold: res.gold, seasonEnd: res.seasonEnd, season };
    panel = 'night';
    focus = 0;
    fade = 1;
    pickSeed();
    beep(snd(), 330, 200, 'sine', 0.04);
    beep(snd(), 262, 300, 'sine', 0.04);
    save();
  };

  const wake = () => {
    if (f.over) {
      if (ended) return;
      ended = true;
      writeJSON(key(), null);
      ctx.onShareText?.(S.share(score(f), f.done));
      loop.stop();
      render();
      ctx.onGameOver(score(f));
      return;
    }
    if (night?.seasonEnd) say(S.newSeason(S.seasons[f.season]!), 2.4);
    panel = 'none';
    night = null;
    beep(snd(), 660, 120, 'triangle', 0.04);
  };

  // ---- drawing --------------------------------------------------------

  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y, max);
  };

  const drawCrop = (g: CanvasRenderingContext2D, id: string, st: number, x: number, y: number, dead: boolean, sway: number) => {
    const c = cropById(id);
    const leaf = dead ? '#78716c' : '#16a34a';
    const leaf2 = dead ? '#57534e' : '#22c55e';
    g.save();
    g.translate(x, y + 14);
    if (!dead) g.rotate(sway);
    if (st === 0) {
      g.fillStyle = leaf2;
      g.beginPath();
      g.ellipse(-3, -4, 3, 1.6, -0.5, 0, Math.PI * 2);
      g.ellipse(3, -4, 3, 1.6, 0.5, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return;
    }
    const style = STYLE[id]!;
    const h = st === 1 ? 12 : 20;
    if (style === 'tall') {
      g.strokeStyle = '#a16207';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -(st === 3 ? 30 : h + 4));
      g.stroke();
    }
    g.fillStyle = leaf;
    for (let k = 0; k < (st === 1 ? 3 : 5); k++) {
      const a = -Math.PI / 2 + (k - (st === 1 ? 1 : 2)) * 0.5;
      g.beginPath();
      g.ellipse(Math.cos(a) * h * 0.4, -h * 0.4 + Math.sin(a) * h * 0.35 - (style === 'tall' ? 6 : 0), h * 0.32, h * 0.14, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = leaf2;
    g.beginPath();
    g.ellipse(0, -h * 0.55 - (style === 'tall' ? 8 : 0), h * 0.22, h * 0.32, 0, 0, Math.PI * 2);
    g.fill();
    if (st === 3 && !dead) {
      g.fillStyle = c.col;
      if (style === 'root') {
        g.beginPath();
        g.ellipse(0, -2, 7, 5, 0, 0, Math.PI * 2);
        g.fill();
      } else if (style === 'gourd') {
        g.beginPath();
        g.ellipse(4, -6, 11, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.2)';
        g.lineWidth = 1;
        for (const dx of [-3, 4, 11]) {
          g.beginPath();
          g.ellipse(dx * 0.6 + 2, -6, 3, 8, 0, 0, Math.PI * 2);
          g.stroke();
        }
      } else {
        const pts = style === 'tall' ? [[-5, -18], [5, -14], [-4, -26], [4, -24]] : [[-6, -10], [5, -12], [0, -17], [-2, -6], [7, -6]];
        for (const [px, py] of pts) {
          g.beginPath();
          g.arc(px!, py!, style === 'tall' ? 3.6 : 3, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath();
      g.arc(-2, -8, 1.5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  const drawScene = (g: CanvasRenderingContext2D) => {
    const sn = Math.min(2, f.season);
    g.fillStyle = GRASS[sn]!;
    g.fillRect(0, 60, W, 420);
    // Grass tufts.
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 1;
    for (let k = 0; k < 120; k++) {
      const x = (k * 97) % W;
      const y = 62 + ((k * 61) % 414);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 2, y - 4);
      g.moveTo(x + 3, y);
      g.lineTo(x + 4, y - 3);
      g.stroke();
    }
    // Farmhouse and trees.
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.fillRect(24, 104, 84, 8);
    g.fillStyle = '#fef3c7';
    g.fillRect(28, 76, 76, 32);
    g.fillStyle = '#b91c1c';
    g.beginPath();
    g.moveTo(20, 78);
    g.lineTo(66, 58);
    g.lineTo(112, 78);
    g.closePath();
    g.fill();
    g.fillStyle = '#7c2d12';
    g.fillRect(58, 88, 14, 20);
    g.fillStyle = f.rain ? '#fde68a' : '#93c5fd';
    g.fillRect(36, 84, 12, 10);
    g.fillRect(84, 84, 12, 10);
    for (const [x, y, r] of [[150, 86, 18], [196, 80, 22], [300, 84, 20], [338, 92, 14]] as const) {
      g.fillStyle = '#78350f';
      g.fillRect(x - 3, y, 6, 22);
      g.fillStyle = LEAF[sn]!;
      g.beginPath();
      g.arc(x, y - 4, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.15)';
      g.beginPath();
      g.arc(x - r * 0.35, y - r * 0.4, r * 0.45, 0, Math.PI * 2);
      g.fill();
    }
    // Shipping bin.
    g.fillStyle = '#92400e';
    roundRectPath(g, 236, 92, 40, 20, 3);
    g.fill();
    g.fillStyle = '#b45309';
    g.fillRect(236, 92, 40, 5);
    if (f.shippedToday.length) {
      g.fillStyle = cropById(f.shippedToday.at(-1)!.id).col;
      g.beginPath();
      g.arc(256, 90, 5, 0, Math.PI * 2);
      g.fill();
    }
    // Field.
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = GX + c * TS;
        const y = GY + r * TS;
        if (r >= f.rows) {
          g.fillStyle = 'rgba(30,60,20,0.25)';
          g.fillRect(x + 1, y + 1, TS - 2, TS - 2);
          for (let k = 0; k < 3; k++) {
            g.fillStyle = '#57534e';
            g.beginPath();
            g.arc(x + 10 + ((c * 13 + r * 7 + k * 17) % 30), y + 12 + ((c * 5 + r * 11 + k * 13) % 26), 3 + (k % 2), 0, Math.PI * 2);
            g.fill();
          }
          continue;
        }
        const t = f.tiles[r * COLS + c]!;
        if (t.tilled) {
          g.fillStyle = t.wet ? '#4a2c17' : '#8b5a2b';
          roundRectPath(g, x + 2, y + 2, TS - 4, TS - 4, 6);
          g.fill();
          g.strokeStyle = t.wet ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.15)';
          g.lineWidth = 2;
          for (let k = 0; k < 3; k++) {
            g.beginPath();
            g.moveTo(x + 8, y + 12 + k * 13);
            g.lineTo(x + TS - 8, y + 12 + k * 13);
            g.stroke();
          }
          if (t.wet) {
            g.fillStyle = 'rgba(147,197,253,0.18)';
            roundRectPath(g, x + 2, y + 2, TS - 4, TS - 4, 6);
            g.fill();
          }
        } else {
          g.strokeStyle = 'rgba(0,0,0,0.08)';
          g.lineWidth = 1;
          g.strokeRect(x + 0.5, y + 0.5, TS - 1, TS - 1);
        }
        if (t.sprinkler) {
          g.fillStyle = '#64748b';
          g.fillRect(x + TS / 2 - 3, y + 20, 6, 16);
          g.fillStyle = '#cbd5e1';
          g.beginPath();
          g.arc(x + TS / 2, y + 20, 7, 0, Math.PI * 2);
          g.fill();
          if (f.day === 0 || f.tiles.some((q) => q.wet)) {
            g.strokeStyle = 'rgba(125,211,252,0.6)';
            g.lineWidth = 1.5;
            const a = rm() ? 0 : time * 3;
            for (let k = 0; k < 4; k++) {
              g.beginPath();
              g.arc(x + TS / 2, y + 20, 12, a + (k * Math.PI) / 2, a + (k * Math.PI) / 2 + 0.6);
              g.stroke();
            }
          }
        }
        if (t.plant) {
          const sway = rm() ? 0 : Math.sin(time * 1.6 + c + r * 0.7) * 0.05;
          drawCrop(g, t.plant.id, stage(t.plant), x + TS / 2, y + TS / 2, t.plant.dead, sway);
          if (ripe(t.plant)) {
            g.strokeStyle = `rgba(253,224,71,${0.5 + 0.4 * Math.sin(time * 4)})`;
            g.lineWidth = 2;
            roundRectPath(g, x + 3, y + 3, TS - 6, TS - 6, 7);
            g.stroke();
            if (t.plant.perfect) text(g, '★', x + TS - 9, y + 10, '700 10px system-ui, sans-serif', '#fde047', 'center');
          }
        }
      }
    }
    // Locked-row label.
    if (f.rows < ROWS) {
      const y = GY + f.rows * TS + TS / 2;
      g.fillStyle = 'rgba(0,0,0,0.45)';
      roundRectPath(g, GX + 20, y - 12, COLS * TS - 40, 24, 12);
      g.fill();
      text(g, S.locked(upgradeCost(f, 'row')), W / 2, y, '700 11px system-ui, sans-serif', '#f5f5f4', 'center', COLS * TS - 50);
    }
    // Keyboard cursor.
    if (panel === 'none') {
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.setLineDash([4, 3]);
      g.strokeRect(GX + cursor.c * TS + 2, GY + cursor.r * TS + 2, TS - 4, TS - 4);
      g.setLineDash([]);
    }
    // Rain.
    if (f.rain) {
      g.fillStyle = 'rgba(30,41,59,0.18)';
      g.fillRect(0, 60, W, 420);
      g.strokeStyle = 'rgba(191,219,254,0.6)';
      g.lineWidth = 1;
      for (const d of rain) {
        g.beginPath();
        g.moveTo(d.x, d.y);
        g.lineTo(d.x - 3, d.y + 10);
        g.stroke();
      }
    }
  };

  const layout = () => {
    btns = [];
    if (panel === 'none') {
      TOOLS.forEach((tl, i) => {
        const sub =
          tl === 'seed' ? `${S.crops[seedId] ?? ''} ×${f.seeds[seedId] ?? 0}` : tl === 'sprinkler' ? `×${f.sprinklers}` : undefined;
        btns.push({
          x: 10 + i * 86,
          y: 488,
          w: 80,
          h: 62,
          label: S.tools[i]!,
          sub,
          col: tool === tl ? '#fde047' : undefined,
          on: () => {
            if (tl === 'seed' && tool === 'seed') {
              const own = ownedSeeds();
              if (own.length) seedId = own[(own.indexOf(seedId) + 1) % own.length]!;
            }
            tool = tl;
            if (tl === 'seed') pickSeed();
            beep(snd(), 600, 30, 'triangle', 0.025);
          },
        });
      });
      const third = (W - 40) / 3;
      btns.push({ x: 10, y: 562, w: third, h: 64, label: S.shop, on: () => ((panel = 'shop'), (focus = 0)) });
      btns.push({ x: 20 + third, y: 562, w: third, h: 64, label: S.board, on: () => ((panel = 'board'), (focus = 0)) });
      btns.push({ x: 30 + third * 2, y: 562, w: third, h: 64, label: S.sleep, col: '#a5b4fc', on: sleep });
    } else if (panel === 'shop') {
      const crops = CROPS.filter((c) => c.season === f.season);
      crops.forEach((c, i) => {
        const y = 128 + i * 62;
        btns.push({ x: 188, y, w: 72, h: 44, label: S.buy1(c.seed), off: f.gold < c.seed, on: () => buySeeds(f, c.id, 1) && bought() });
        btns.push({ x: 266, y, w: 68, h: 44, label: S.buy5(c.seed * 5), off: f.gold < c.seed * 5, on: () => buySeeds(f, c.id, 5) && bought() });
      });
      (['row', 'sprinkler', 'can', 'energy'] as Upgrade[]).forEach((u, i) => {
        const y = 352 + i * 56;
        const can = canUpgrade(f, u);
        const cost = upgradeCost(f, u);
        btns.push({ x: 254, y, w: 80, h: 44, label: can ? S.gold(cost) : S.maxed, off: !can || f.gold < cost, on: () => buy(f, u) && bought() });
      });
      btns.push({ x: 90, y: 580, w: 180, h: 48, label: S.close, on: () => (panel = 'none') });
    } else if (panel === 'board') {
      btns.push({ x: 90, y: 520, w: 180, h: 48, label: S.close, on: () => (panel = 'none') });
    } else if (panel === 'night') {
      btns.push({ x: 70, y: 430, w: 220, h: 54, label: f.over ? S.finish : S.wake, col: '#fde047', on: wake });
    }
    focus = Math.min(focus, btns.length - 1);
  };

  const bought = () => {
    beep(snd(), 990, 80, 'triangle', 0.04);
    pickSeed();
    save();
    return true;
  };

  const drawBtn = (g: CanvasRenderingContext2D, b: Btn, i: number) => {
    g.fillStyle = b.off ? 'rgba(68,64,60,0.85)' : 'rgba(41,37,36,0.92)';
    roundRectPath(g, b.x, b.y, b.w, b.h, 10);
    g.fill();
    g.strokeStyle = i === focus && kb ? '#fff' : b.col ?? 'rgba(255,255,255,0.15)';
    g.lineWidth = i === focus && kb ? 2.5 : b.col ? 2 : 1;
    g.stroke();
    const col = b.off ? '#a8a29e' : b.col ?? '#fafaf9';
    if (b.sub !== undefined) {
      text(g, b.label, b.x + b.w / 2, b.y + b.h / 2 - 9, '800 13px system-ui, sans-serif', col, 'center', b.w - 8);
      text(g, b.sub, b.x + b.w / 2, b.y + b.h / 2 + 11, '600 10px system-ui, sans-serif', '#d6d3d1', 'center', b.w - 8);
    } else text(g, b.label, b.x + b.w / 2, b.y + b.h / 2, '800 13px system-ui, sans-serif', col, 'center', b.w - 8);
  };

  let kb = false;

  const card = (g: CanvasRenderingContext2D, y: number, h: number) => {
    g.fillStyle = 'rgba(12,10,9,0.7)';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fef3c7';
    roundRectPath(g, 14, y, W - 28, h, 16);
    g.fill();
    g.strokeStyle = '#92400e';
    g.lineWidth = 3;
    g.stroke();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    layout();
    const sn = Math.min(2, f.season);
    const sky = g.createLinearGradient(0, 0, 0, 60);
    sky.addColorStop(0, f.rain ? '#475569' : ['#7dd3fc', '#38bdf8', '#fdba74'][sn]!);
    sky.addColorStop(1, f.rain ? '#64748b' : ['#bae6fd', '#7dd3fc', '#fed7aa'][sn]!);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, 60);
    drawScene(g);
    // HUD.
    g.fillStyle = 'rgba(28,25,23,0.78)';
    roundRectPath(g, 6, 6, W - 12, 46, 12);
    g.fill();
    text(g, S.day(S.seasons[sn]!, f.day + 1), 16, 20, '800 13px system-ui, sans-serif', '#fef3c7');
    text(g, S.gold(f.gold), 16, 38, '900 14px system-ui, sans-serif', '#fde047');
    text(g, f.rain ? '🌧' : '☀', 132, 29, '400 20px system-ui, sans-serif', '#fff', 'center');
    const ew = 170;
    g.fillStyle = 'rgba(255,255,255,0.15)';
    roundRectPath(g, W - ew - 16, 22, ew, 14, 7);
    g.fill();
    const fr = f.energy / f.maxEnergy;
    g.fillStyle = fr > 0.3 ? '#4ade80' : '#f87171';
    roundRectPath(g, W - ew - 16, 22, Math.max(14, ew * fr), 14, 7);
    g.fill();
    text(g, `⚡ ${f.energy}/${f.maxEnergy}`, W - 16 - ew / 2, 29, '800 10px system-ui, sans-serif', '#1c1917', 'center');
    // Toolbar background.
    g.fillStyle = '#44403c';
    g.fillRect(0, 480, W, H - 480);
    g.fillStyle = '#57534e';
    g.fillRect(0, 480, W, 3);
    if (panel === 'none') btns.forEach((b, i) => drawBtn(g, b, i));
    // Effects.
    for (const p of fx) {
      const a = 1 - p.life / (p.text ? 1.2 : 0.6);
      g.globalAlpha = Math.max(0, a);
      if (p.text) {
        g.font = '900 14px system-ui, sans-serif';
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(0,0,0,0.6)';
        g.textAlign = 'center';
        g.strokeText(p.text, p.x, p.y);
        text(g, p.text, p.x, p.y, '900 14px system-ui, sans-serif', p.col, 'center');
      } else {
        g.fillStyle = p.col;
        g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }
    }
    g.globalAlpha = 1;
    if (f.day === 0 && f.season === 0 && f.shippedToday.length === 0 && !f.tiles.some((t) => t.tilled) && panel === 'none')
      text(g, S.hint, W / 2, GY + f.rows * TS + 50, '700 11.5px system-ui, sans-serif', '#1c1917', 'center', W - 30);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.fillStyle = 'rgba(28,25,23,0.85)';
      roundRectPath(g, 30, 434, W - 60, 34, 12);
      g.fill();
      text(g, toast.text, W / 2, 451, '700 12.5px system-ui, sans-serif', '#fef3c7', 'center', W - 76);
      g.globalAlpha = 1;
    }
    if (panel === 'shop') drawShop(g);
    else if (panel === 'board') drawBoard(g);
    else if (panel === 'night') drawNight(g);
  };

  const drawShop = (g: CanvasRenderingContext2D) => {
    card(g, 64, 506);
    text(g, S.seedsTitle(S.seasons[f.season]!), 30, 96, '900 16px system-ui, sans-serif', '#78350f');
    text(g, S.gold(f.gold), W - 30, 96, '900 15px system-ui, sans-serif', '#b45309', 'right');
    CROPS.filter((c) => c.season === f.season).forEach((c, i) => {
      const y = 128 + i * 62;
      g.fillStyle = 'rgba(146,64,14,0.1)';
      roundRectPath(g, 24, y - 4, W - 48, 52, 10);
      g.fill();
      drawCrop(g, c.id, 3, 44, y + 14, false, 0);
      text(g, `${S.crops[c.id]} (${f.seeds[c.id] ?? 0})`, 66, y + 12, '800 13px system-ui, sans-serif', '#1c1917', 'left', 126);
      text(g, S.grow(c.grow, c.regrow), 66, y + 30, '600 10px system-ui, sans-serif', '#57534e', 'left', 126);
    });
    text(g, S.upgrades, 30, 334, '900 15px system-ui, sans-serif', '#78350f');
    (['row', 'sprinkler', 'can', 'energy'] as Upgrade[]).forEach((u, i) => {
      text(g, S.up[u]!, 30, 374 + i * 56, '700 11.5px system-ui, sans-serif', '#1c1917', 'left', 224);
    });
    btns.forEach((b, i) => drawBtn(g, b, i));
  };

  const drawBoard = (g: CanvasRenderingContext2D) => {
    card(g, 110, 470);
    text(g, S.reqTitle(S.seasons[f.season]!), W / 2, 144, '900 17px system-ui, sans-serif', '#78350f', 'center');
    f.requests.forEach((q, i) => {
      const y = 180 + i * 104;
      g.fillStyle = 'rgba(146,64,14,0.1)';
      roundRectPath(g, 28, y, W - 56, 90, 12);
      g.fill();
      drawCrop(g, q.id, 3, 56, y + 40, false, 0);
      text(g, S.reqLine(S.crops[q.id]!, q.got, q.n), 88, y + 24, '800 14px system-ui, sans-serif', '#1c1917');
      g.fillStyle = 'rgba(0,0,0,0.12)';
      roundRectPath(g, 88, y + 42, W - 140, 12, 6);
      g.fill();
      g.fillStyle = q.got >= q.n ? '#16a34a' : '#f59e0b';
      roundRectPath(g, 88, y + 42, Math.max(12, ((W - 140) * q.got) / q.n), 12, 6);
      g.fill();
      text(g, q.got >= q.n ? S.doneMark : S.reward(q.reward), 88, y + 72, '700 11px system-ui, sans-serif', q.got >= q.n ? '#15803d' : '#92400e');
    });
    btns.forEach((b, i) => drawBtn(g, b, i));
  };

  const drawNight = (g: CanvasRenderingContext2D) => {
    g.fillStyle = `rgba(15,23,42,${0.75 + fade * 0.25})`;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 50; k++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(time * 2 + k)})`;
      g.fillRect((k * 71) % W, (k * 37) % 200, 1.5, 1.5);
    }
    g.fillStyle = '#fef9c3';
    g.beginPath();
    g.arc(290, 70, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(15,23,42,0.9)';
    g.beginPath();
    g.arc(300, 64, 20, 0, Math.PI * 2);
    g.fill();
    if (!night) return;
    text(g, S.night(night.day), W / 2, 200, '900 26px system-ui, sans-serif', '#e0e7ff', 'center');
    text(g, night.gold ? S.shippedLine(night.gold) : S.nothing, W / 2, 250, '800 16px system-ui, sans-serif', night.gold ? '#fde047' : '#a5b4fc', 'center', W - 40);
    if (f.over) text(g, S.harvestEnd, W / 2, 300, '800 15px system-ui, sans-serif', '#bbf7d0', 'center', W - 40);
    else {
      if (night.seasonEnd) text(g, S.seasonOver(S.seasons[night.season]!), W / 2, 290, '700 12px system-ui, sans-serif', '#fca5a5', 'center', W - 40);
      text(g, f.rain ? S.rainTomorrow : S.sunTomorrow, W / 2, 330, '700 13px system-ui, sans-serif', '#c7d2fe', 'center', W - 40);
    }
    btns.forEach((b, i) => drawBtn(g, b, i));
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    fade = Math.max(0, fade - dt);
    for (const p of fx) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.text) p.vy += 200 * dt;
    }
    fx = fx.filter((p) => p.life < (p.text ? 1.2 : 0.6));
    if (f.rain && !rm()) {
      while (rain.length < 70) rain.push({ x: Math.random() * (W + 40), y: 60 + Math.random() * 420 });
      for (const d of rain) {
        d.y += 420 * dt;
        d.x -= 120 * dt;
        if (d.y > 480) {
          d.y = 60;
          d.x = Math.random() * (W + 40);
        }
      }
    } else rain = [];
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Farm | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.tiles) && saved.tiles.length === COLS * ROWS && !saved.over) f = saved;
    else {
      f = createFarm(Date.now(), diff());
      writeJSON(k, null);
    }
    tool = 'hoe';
    pickSeed();
    panel = 'none';
    night = null;
    focus = 0;
    fx = [];
    ended = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __farm: () => f });

  const hit = (x: number, y: number) => btns.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      layout();
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase !== 'down') return;
        const i = hit(a.x, a.y);
        if (i >= 0) {
          if (!btns[i]!.off) btns[i]!.on();
          return;
        }
        if (panel !== 'none') return;
        const c = Math.floor((a.x - GX) / TS);
        const r = Math.floor((a.y - GY) / TS);
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
          cursor = { c, r };
          if (r >= f.rows) {
            panel = 'shop';
            focus = 0;
          } else tap(c, r);
        }
        return;
      }
      kb = true;
      if (panel !== 'none') {
        if (a.type === 'direction' && a.pressed) {
          const d = a.dir === 'up' || a.dir === 'left' ? -1 : 1;
          focus = (focus + d + btns.length) % btns.length;
        } else if (a.type === 'primary') {
          const b = btns[focus];
          if (b && !b.off) b.on();
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        if (a.dir === 'left') cursor.c = Math.max(0, cursor.c - 1);
        if (a.dir === 'right') cursor.c = Math.min(COLS - 1, cursor.c + 1);
        if (a.dir === 'up') cursor.r = Math.max(0, cursor.r - 1);
        if (a.dir === 'down') cursor.r = Math.min(f.rows - 1, cursor.r + 1);
      } else if (a.type === 'primary') tap(cursor.c, cursor.r);
      else if (a.type === 'digit' && !a.erase) {
        const v = a.value;
        if (v >= 1 && v <= 7) btns[v - 1]?.on();
      } else if (a.type === 'key') {
        const own = ownedSeeds();
        if (own.length) seedId = own[(own.indexOf(seedId) + (a.key === 'q' ? own.length - 1 : 1)) % own.length]!;
        tool = 'seed';
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
