import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  adjacent,
  advance,
  apply,
  begin,
  buy,
  clearMatches,
  collapse,
  createRun,
  endTurn,
  findMatches,
  N,
  skill,
  skillCost,
  trySwap,
  turnsLeft,
  upCost,
  xpNeed,
  type Kind,
  type Run,
  type Upgrade,
} from './logic';

export const W = 360;
export const H = 640;
const TS = 48;
const BX = (W - N * TS) / 2;
const BY = 298;
const GEM_COL: Record<Kind, [string, string]> = {
  sword: ['#f87171', '#991b1b'],
  shield: ['#60a5fa', '#1e3a8a'],
  heart: ['#f9a8d4', '#be185d'],
  mana: ['#c084fc', '#581c87'],
  coin: ['#fde047', '#a16207'],
};
const ACT_SKY: [string, string][] = [
  ['#14532d', '#365314'],
  ['#1e1b4b', '#0f172a'],
  ['#7c2d12', '#1c1917'],
];
// Monster look: body colour, shape, eyes, extras.
const LOOK: Record<string, { col: string; shape: 'blob' | 'round' | 'tall' | 'wide'; eyes: number; horns?: boolean; wings?: boolean; size: number }> = {
  slime: { col: '#84cc16', shape: 'blob', eyes: 2, size: 0.8 },
  bat: { col: '#57534e', shape: 'round', eyes: 2, wings: true, size: 0.6 },
  goblin: { col: '#65a30d', shape: 'tall', eyes: 2, horns: true, size: 0.8 },
  wolf: { col: '#78716c', shape: 'wide', eyes: 2, horns: true, size: 0.9 },
  skeleton: { col: '#e7e5e4', shape: 'tall', eyes: 2, size: 0.9 },
  wraith: { col: '#a5b4fc', shape: 'blob', eyes: 2, size: 0.95 },
  golem: { col: '#78716c', shape: 'wide', eyes: 1, size: 1.1 },
  harpy: { col: '#c2410c', shape: 'round', eyes: 2, wings: true, size: 0.85 },
  imp: { col: '#dc2626', shape: 'round', eyes: 2, horns: true, size: 0.7 },
  knight: { col: '#44403c', shape: 'tall', eyes: 1, horns: true, size: 1 },
  lich: { col: '#4c1d95', shape: 'tall', eyes: 2, size: 1 },
  drake: { col: '#b91c1c', shape: 'wide', eyes: 2, horns: true, wings: true, size: 1 },
  king: { col: '#4d7c0f', shape: 'tall', eyes: 2, horns: true, size: 1.15 },
  hydra: { col: '#0f766e', shape: 'wide', eyes: 3, horns: true, size: 1.25 },
  dragon: { col: '#dc2626', shape: 'wide', eyes: 2, horns: true, wings: true, size: 1.35 },
};

interface Btn { x: number; y: number; w: number; h: number; label: string; sub?: string; on: () => void; off?: boolean; main?: boolean }

export default function createShardbound(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `shardbound:save:${diff()}`;
  let r: Run = createRun(Date.now(), diff());
  const restored = new Set<string>();
  // Per-gem visual offsets in pixels, for swaps and falls.
  let offs = new Map<number, { x: number; y: number; vy: number; lin: boolean }>();
  let phase: 'idle' | 'swap' | 'unswap' | 'clear' | 'fall' | 'enemy' = 'idle';
  let pt = 0;
  let pending: { a: number; b: number } | null = null;
  let clearing: number[] = [];
  let combo = 0;
  let sel = -1;
  let cursor = 24;
  let kb = false;
  let downAt: { i: number; x: number; y: number } | null = null;
  let floats: { x: number; y: number; text: string; col: string; life: number }[] = [];
  let parts: { x: number; y: number; vx: number; vy: number; tx: number; ty: number; life: number; col: string }[] = [];
  let hitFlash = 0;
  let hurtFlash = 0;
  let lunge = 0;
  let shake = 0;
  let time = 0;
  let winInfo: { xp: number; gold: number; up: boolean } | null = null;
  let btns: Btn[] = [];
  let focus = 0;
  let endT = -1;
  let ended = false;
  let lastStatus = '';
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), r.phase === 'over' || r.phase === 'done' ? null : r);
  const cellXY = (i: number) => [BX + (i % N) * TS, BY + Math.floor(i / N) * TS] as const;
  const status = () => {
    ctx.onScore(r.score);
    const st = S.status(r.act + 1, r.fight + 1, r.hero.lv);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const float = (x: number, y: number, text: string, col: string) => floats.push({ x, y, text, col, life: 0 });

  // ---- turn flow ------------------------------------------------------

  const startSwap = (a: number, b: number) => {
    if (phase !== 'idle' || r.phase !== 'battle' || !adjacent(a, b)) return;
    sel = -1;
    const ga = r.board[a]!;
    const gb = r.board[b]!;
    const [ax, ay] = cellXY(a);
    const [bx, by] = cellXY(b);
    if (trySwap(r, a, b)) {
      offs.set(ga.id, { x: ax - bx, y: ay - by, vy: 0, lin: true });
      offs.set(gb.id, { x: bx - ax, y: by - ay, vy: 0, lin: true });
      pending = { a, b };
      combo = 0;
      phase = 'swap';
      beep(snd(), 440, 40, 'triangle', 0.03);
    } else {
      // Bounce out and back.
      offs.set(ga.id, { x: (bx - ax) * 0.4, y: (by - ay) * 0.4, vy: 0, lin: true });
      offs.set(gb.id, { x: (ax - bx) * 0.4, y: (ay - by) * 0.4, vy: 0, lin: true });
      phase = 'unswap';
      beep(snd(), 160, 80, 'square', 0.02);
    }
  };

  const doClear = () => {
    const runs = findMatches(r.board);
    if (!runs.length) return finishTurn();
    const keep = pending && combo === 0 ? [pending.a, pending.b] : [];
    const kinds = new Map<number, Kind>();
    for (const run of runs) for (const i of run) kinds.set(i, r.board[i]!.k);
    const { tally, cleared, bombs } = clearMatches(r, runs, keep);
    const hit = apply(r, tally, combo);
    clearing = cleared;
    // Shards fly to the monster, the HP bar, the guard or the meter.
    for (const i of cleared) {
      const [x, y] = cellXY(i);
      const k = kinds.get(i) ?? 'sword';
      const [tx, ty] = k === 'sword' ? [180, 140] : k === 'heart' ? [70, 262] : k === 'shield' ? [24, 262] : k === 'mana' ? [300, 262] : [330, 22];
      for (let n = 0; n < (rm() ? 1 : 3); n++)
        parts.push({ x: x + TS / 2, y: y + TS / 2, vx: (Math.random() - 0.5) * 240, vy: -80 - Math.random() * 160, tx, ty, life: 0, col: GEM_COL[k][0] });
    }
    if (bombs.length) {
      shake = 0.6;
      beep(snd(), 90, 220, 'sawtooth', 0.05);
    }
    if (hit.dmg) {
      float(180 + (Math.random() - 0.5) * 60, 120, `-${hit.dmg}`, '#fecaca');
      hitFlash = 0.25;
    }
    if (hit.heal) float(80, 246, `+${hit.heal}`, '#bbf7d0');
    if (hit.guard) float(30, 246, `+${hit.guard}🛡`, '#bfdbfe');
    if (combo >= 1) float(W / 2, BY - 18, S.combo(combo + 1), '#fde047');
    beep(snd(), 520 + combo * 110, 90, 'triangle', 0.045);
    if (combo >= 2) haptic(ctx.settings.vibration, 15);
    combo++;
    phase = 'clear';
    pt = 0;
  };

  const doFall = () => {
    const falls = collapse(r);
    for (const [id, cells] of falls) offs.set(id, { x: 0, y: -cells * TS, vy: 0, lin: false });
    clearing = [];
    phase = 'fall';
  };

  const finishTurn = () => {
    pending = null;
    const res = endTurn(r);
    if (res.won) {
      winInfo = { xp: 0, gold: 0, up: res.levelUp };
      winInfo.xp = r.foe.boss ? 60 : 20 + r.act * 8;
      winInfo.gold = r.foe.boss ? 60 : 15;
      for (let k = 0; k < 4; k++) beep(snd(), 523 + k * 131, 150, 'triangle', 0.05);
      if (res.levelUp) beep(snd(), 1046, 400, 'triangle', 0.05);
      haptic(ctx.settings.vibration, [30, 40, 60]);
      focus = 0;
      phase = 'idle';
      save();
      return;
    }
    if (res.attack || res.blocked) {
      lunge = 1;
      phase = 'enemy';
      pt = 0;
      if (res.attack) {
        hurtFlash = 0.5;
        shake = 1;
        float(180, 262, `-${res.attack}`, '#fca5a5');
        beep(snd(), 120, 260, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, 60);
      }
      if (res.blocked) {
        float(30, 230, `🛡${res.blocked}`, '#93c5fd');
        beep(snd(), 300, 120, 'square', 0.04);
      }
    } else phase = 'idle';
    save();
  };

  const castBlaze = () => {
    if (phase !== 'idle' || r.phase !== 'battle') return;
    const dmg = skill(r);
    if (!dmg) return;
    float(180, 110, `-${dmg}`, '#fdba74');
    hitFlash = 0.4;
    shake = 0.8;
    for (let k = 0; k < (rm() ? 6 : 40); k++) {
      const a = Math.random() * Math.PI * 2;
      parts.push({ x: 180, y: 140, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, tx: -1, ty: -1, life: 0, col: ['#fb923c', '#fde047', '#ef4444'][k % 3]! });
    }
    beep(snd(), 200, 400, 'sawtooth', 0.06);
    haptic(ctx.settings.vibration, 40);
    if (r.foe.hp <= 0) finishTurn();
    else save();
  };

  // ---- drawing ----------------------------------------------------------

  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y, max);
  };

  const drawGem = (g: CanvasRenderingContext2D, k: Kind, bomb: boolean, x: number, y: number, s: number) => {
    const cx = x + s / 2;
    const cy = y + s / 2;
    const rr = s * 0.38;
    const [hi, lo] = GEM_COL[k];
    const gr = g.createRadialGradient(cx - rr * 0.4, cy - rr * 0.4, 1, cx, cy, rr * 1.2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.3, hi);
    gr.addColorStop(1, lo);
    g.fillStyle = gr;
    g.beginPath();
    if (k === 'sword') {
      for (let i = 0; i < 6; i++) g.lineTo(cx + Math.cos((i / 6) * Math.PI * 2) * rr, cy + Math.sin((i / 6) * Math.PI * 2) * rr);
    } else if (k === 'shield') {
      g.moveTo(cx - rr, cy - rr * 0.8);
      g.lineTo(cx + rr, cy - rr * 0.8);
      g.lineTo(cx + rr * 0.85, cy + rr * 0.2);
      g.lineTo(cx, cy + rr);
      g.lineTo(cx - rr * 0.85, cy + rr * 0.2);
    } else if (k === 'heart') {
      g.moveTo(cx, cy + rr);
      g.bezierCurveTo(cx - rr * 1.5, cy - rr * 0.1, cx - rr * 0.6, cy - rr * 1.3, cx, cy - rr * 0.45);
      g.bezierCurveTo(cx + rr * 0.6, cy - rr * 1.3, cx + rr * 1.5, cy - rr * 0.1, cx, cy + rr);
    } else if (k === 'mana') {
      g.moveTo(cx, cy - rr * 1.1);
      g.lineTo(cx + rr * 0.8, cy);
      g.lineTo(cx, cy + rr * 1.1);
      g.lineTo(cx - rr * 0.8, cy);
    } else g.arc(cx, cy, rr, 0, Math.PI * 2);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 1.2;
    g.stroke();
    // Icon.
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 2;
    if (k === 'sword') {
      g.beginPath();
      g.moveTo(cx - rr * 0.45, cy + rr * 0.45);
      g.lineTo(cx + rr * 0.45, cy - rr * 0.45);
      g.moveTo(cx - rr * 0.5, cy + rr * 0.1);
      g.lineTo(cx - rr * 0.1, cy + rr * 0.5);
      g.stroke();
    } else if (k === 'coin') {
      text(g, '$', cx, cy + 1, `900 ${s * 0.36}px system-ui, sans-serif`, '#713f12', 'center');
    } else if (k === 'mana') {
      g.beginPath();
      g.arc(cx, cy, rr * 0.18, 0, Math.PI * 2);
      g.fill();
    }
    if (bomb) {
      g.strokeStyle = `rgba(255,255,255,${0.6 + 0.4 * Math.sin(time * 8)})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(cx, cy, rr * 1.15, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#1c1917';
      g.beginPath();
      g.arc(cx + rr * 0.6, cy - rr * 0.6, rr * 0.28, 0, Math.PI * 2);
      g.fill();
    }
  };

  const drawFoe = (g: CanvasRenderingContext2D) => {
    const f = r.foe;
    const L = LOOK[f.id] ?? LOOK.slime!;
    const bob = rm() ? 0 : Math.sin(time * 2) * 4;
    const cx = 180;
    const cy = 156 + bob + lunge * 30;
    const s = 46 * Math.min(1.2, L.size) * (1 + lunge * 0.12);
    g.save();
    g.translate(cx, cy);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(0, s * 0.95 - bob - lunge * 30, s * 0.9, s * 0.18, 0, 0, Math.PI * 2);
    g.fill();
    const body = hitFlash > 0 ? '#fff' : L.col;
    if (L.wings) {
      g.fillStyle = hitFlash > 0 ? '#fff' : 'rgba(0,0,0,0.45)';
      const flap = rm() ? 0 : Math.sin(time * 8) * 0.3;
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(sx * s * 0.4, -s * 0.2);
        g.quadraticCurveTo(sx * s * 1.6, -s * (1.1 + flap), sx * s * 1.4, s * 0.3);
        g.quadraticCurveTo(sx * s * 0.9, s * 0.1, sx * s * 0.4, s * 0.3);
        g.fill();
      }
    }
    const gr = g.createRadialGradient(-s * 0.3, -s * 0.4, 2, 0, 0, s * 1.2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.2, body);
    gr.addColorStop(1, '#000');
    g.fillStyle = gr;
    g.beginPath();
    if (L.shape === 'blob') {
      g.moveTo(-s, s * 0.8);
      g.quadraticCurveTo(-s * 1.05, -s * 1.1, 0, -s);
      g.quadraticCurveTo(s * 1.05, -s * 1.1, s, s * 0.8);
      for (let k = 0; k < 4; k++) g.quadraticCurveTo(s * (0.75 - k * 0.5), s * (k % 2 ? 0.95 : 0.6), s * (0.5 - k * 0.5), s * 0.8);
    } else if (L.shape === 'round') g.arc(0, 0, s * 0.85, 0, Math.PI * 2);
    else if (L.shape === 'tall') g.ellipse(0, 0, s * 0.62, s, 0, 0, Math.PI * 2);
    else g.ellipse(0, s * 0.1, s * 1.05, s * 0.75, 0, 0, Math.PI * 2);
    g.fill();
    if (L.horns) {
      g.fillStyle = hitFlash > 0 ? '#fff' : '#fef3c7';
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(sx * s * 0.25, -s * 0.7);
        g.quadraticCurveTo(sx * s * 0.7, -s * 1.2, sx * s * 0.55, -s * 1.35);
        g.quadraticCurveTo(sx * s * 0.5, -s * 0.95, sx * s * 0.05, -s * 0.75);
        g.fill();
      }
    }
    const ey = -s * 0.2;
    for (let e = 0; e < L.eyes; e++) {
      const ex = L.eyes === 1 ? 0 : (e / (L.eyes - 1) - 0.5) * s * 0.7;
      g.fillStyle = '#fef9c3';
      g.beginPath();
      g.ellipse(ex, ey, s * 0.13, s * 0.15, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = f.boss ? '#dc2626' : '#111';
      g.beginPath();
      g.arc(ex, ey + s * 0.03, s * 0.065, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, s * 0.2, s * 0.25, 0.2, Math.PI - 0.2);
    g.stroke();
    g.restore();
  };

  const bar = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frac: number, col: string, label: string) => {
    g.fillStyle = 'rgba(0,0,0,0.5)';
    roundRectPath(g, x, y, w, h, h / 2);
    g.fill();
    g.fillStyle = col;
    roundRectPath(g, x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2);
    g.fill();
    text(g, label, x + w / 2, y + h / 2 + 0.5, `800 ${h - 3}px system-ui, sans-serif`, '#fff', 'center');
  };

  const layout = () => {
    btns = [];
    if (r.phase === 'won') btns.push({ x: 70, y: 400, w: W - 140, h: 54, label: S.cont, main: true, on: () => cont() });
    else if (r.phase === 'shop') {
      (['blade', 'plate', 'vigor', 'focus', 'potion'] as Upgrade[]).forEach((u, i) => {
        const [name, desc] = S.ups[u]!;
        const cost = upCost(r, u);
        const off = r.hero.gold < cost || (u === 'potion' && r.hero.hp >= r.hero.max) || (u === 'focus' && r.hero.focus >= 3);
        btns.push({ x: 24, y: 132 + i * 74, w: W - 48, h: 64, label: `${name} · ${cost}g`, sub: desc, off, on: () => buy(r, u) && (beep(snd(), 990, 80, 'triangle', 0.04), save()) });
      });
      btns.push({ x: 70, y: 520, w: W - 140, h: 52, label: S.leave, main: true, on: () => (begin(r), (phase = 'idle'), save()) });
    } else if (r.phase === 'over' || r.phase === 'done') btns.push({ x: 70, y: 400, w: W - 140, h: 54, label: S.finish, main: true, on: () => finish() });
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const cont = () => {
    const act = r.act;
    advance(r);
    if (r.act !== act) ctx.onStage?.(r.act + 1, r);
    winInfo = null;
    offs = new Map();
    phase = 'idle';
    save();
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    if (r.phase === 'done') ctx.onStage?.(1);
    ctx.onShareText?.(S.share(r.act + 1, r.fight + 1, r.score, r.phase === 'done'));
    loop.stop();
    render();
    ctx.onGameOver(r.score);
  };

  const drawBtn = (g: CanvasRenderingContext2D, b: Btn, i: number) => {
    g.fillStyle = b.main ? '#b45309' : b.off ? 'rgba(41,37,36,0.7)' : 'rgba(41,37,36,0.95)';
    roundRectPath(g, b.x, b.y, b.w, b.h, 12);
    g.fill();
    g.strokeStyle = kb && i === focus ? '#fff' : b.main ? '#fbbf24' : 'rgba(251,191,36,0.35)';
    g.lineWidth = kb && i === focus ? 3 : 1.5;
    g.stroke();
    const col = b.off ? '#78716c' : '#fef3c7';
    if (b.sub) {
      text(g, b.label, b.x + 14, b.y + 22, '800 14px system-ui, sans-serif', col, 'left', b.w - 28);
      text(g, b.sub, b.x + 14, b.y + 44, '600 11px system-ui, sans-serif', b.off ? '#57534e' : '#d6d3d1', 'left', b.w - 28);
    } else text(g, b.label, b.x + b.w / 2, b.y + b.h / 2, '900 16px system-ui, sans-serif', col, 'center', b.w - 16);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    layout();
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 6);
    const [s0, s1] = ACT_SKY[Math.min(2, r.act)]!;
    const sky = g.createLinearGradient(0, 0, 0, 290);
    sky.addColorStop(0, s0);
    sky.addColorStop(1, s1);
    g.fillStyle = sky;
    g.fillRect(-10, -10, W + 20, 300);
    // Scenery silhouettes per act.
    g.fillStyle = 'rgba(0,0,0,0.3)';
    for (let k = 0; k < 7; k++) {
      const x = k * 60 - 10;
      if (r.act === 0) {
        g.beginPath();
        g.moveTo(x, 230);
        g.lineTo(x + 30, 120 + (k % 3) * 25);
        g.lineTo(x + 60, 230);
        g.fill();
      } else if (r.act === 1) g.fillRect(x + 10, 110 + (k % 2) * 30, 24, 130);
      else {
        g.beginPath();
        g.moveTo(x - 20, 230);
        g.lineTo(x + 30, 140 + (k % 3) * 20);
        g.lineTo(x + 80, 230);
        g.fill();
      }
    }
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(-10, 226, W + 20, 70);
    if (r.phase === 'battle' || r.phase === 'won') drawFoe(g);
    if (hurtFlash > 0) {
      g.fillStyle = `rgba(220,38,38,${hurtFlash * 0.5})`;
      g.fillRect(-10, -10, W + 20, H + 20);
    }
    g.restore();
    // Foe name and HP.
    const f = r.foe;
    text(g, S.fight(r.act + 1, r.fight + 1), 12, 18, '700 11px system-ui, sans-serif', '#e7e5e4');
    text(g, S.gold(r.hero.gold), W - 12, 18, '800 12px system-ui, sans-serif', '#fde047', 'right');
    text(g, (f.boss ? `${S.boss} · ` : '') + (S.foes[f.id] ?? f.id), W / 2, 42, '900 16px system-ui, sans-serif', f.boss ? '#fca5a5' : '#fafaf9', 'center');
    bar(g, 70, 54, W - 140, 12, f.hp / f.max, '#dc2626', `${f.hp}/${f.max}`);
    if (r.phase === 'battle') {
      const t = turnsLeft(r);
      g.fillStyle = t === 1 ? '#dc2626' : 'rgba(0,0,0,0.55)';
      roundRectPath(g, W / 2 - 52, 214, 104, 22, 11);
      g.fill();
      text(g, t === 1 ? S.attackNow : S.attackIn(t), W / 2, 225, '800 11px system-ui, sans-serif', '#fff', 'center');
    }
    // Hero bar.
    const h = r.hero;
    g.fillStyle = '#1c1917';
    g.fillRect(0, 244, W, 50);
    text(g, `🛡${h.guard}`, 10, 262, '800 13px system-ui, sans-serif', '#93c5fd');
    bar(g, 52, 254, 150, 16, h.hp / h.max, '#16a34a', `${h.hp}/${h.max}`);
    text(g, S.lv(h.lv), 52, 282, '700 10px system-ui, sans-serif', '#d6d3d1');
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(90, 280, 112, 4);
    g.fillStyle = '#fde047';
    g.fillRect(90, 280, (112 * h.xp) / xpNeed(h.lv), 4);
    const ready = h.mana >= skillCost(r);
    g.fillStyle = ready ? `rgba(234,88,12,${0.75 + 0.25 * Math.sin(time * 6)})` : 'rgba(88,28,135,0.6)';
    roundRectPath(g, 214, 250, 136, 38, 12);
    g.fill();
    g.fillStyle = '#c084fc';
    roundRectPath(g, 214, 282, (136 * h.mana) / skillCost(r), 6, 3);
    g.fill();
    text(g, `🔥 ${S.skill} ${h.mana}/${skillCost(r)}`, 282, 267, '800 13px system-ui, sans-serif', ready ? '#fff' : '#e9d5ff', 'center', 128);
    // Board.
    g.fillStyle = '#292524';
    roundRectPath(g, BX - 6, BY - 4, N * TS + 12, N * TS + 8, 12);
    g.fill();
    for (let i = 0; i < N * N; i++) {
      const [x, y] = cellXY(i);
      g.fillStyle = (i + Math.floor(i / N)) % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)';
      g.fillRect(x, y, TS, TS);
    }
    g.save();
    g.beginPath();
    g.rect(BX - 6, BY - 4, N * TS + 12, N * TS + 8);
    g.clip();
    const clearA = phase === 'clear' ? Math.min(1, pt / 0.22) : 0;
    for (let i = 0; i < N * N; i++) {
      const gm = r.board[i];
      if (!gm) continue;
      const [x, y] = cellXY(i);
      const o = offs.get(gm.id);
      let s = TS;
      const ox = o?.x ?? 0;
      const oy = o?.y ?? 0;
      if (i === sel) {
        g.fillStyle = 'rgba(253,224,71,0.3)';
        g.fillRect(x, y, TS, TS);
        s = TS * (1 + 0.06 * Math.sin(time * 10));
      }
      drawGem(g, gm.k, gm.bomb, x + ox - (s - TS) / 2, y + oy - (s - TS) / 2, s);
    }
    // Cleared gems shrink away (they are already gone from the board).
    for (const i of clearing) {
      const [x, y] = cellXY(i);
      g.fillStyle = `rgba(255,255,255,${0.7 * (1 - clearA)})`;
      g.beginPath();
      g.arc(x + TS / 2, y + TS / 2, TS * 0.45 * (1 - clearA * 0.6), 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    if (kb && r.phase === 'battle') {
      const [x, y] = cellXY(cursor);
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.strokeRect(x + 2, y + 2, TS - 4, TS - 4);
    }
    // Shards and numbers.
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      g.globalAlpha = Math.max(0, 1 - p.life / 0.7);
      g.fillStyle = p.col;
      g.beginPath();
      g.arc(p.x, p.y, 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (const fl of floats) {
      g.globalAlpha = Math.max(0, 1 - fl.life);
      g.font = '900 18px system-ui, sans-serif';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.7)';
      g.textAlign = 'center';
      g.strokeText(fl.text, fl.x, fl.y - fl.life * 30);
      text(g, fl.text, fl.x, fl.y - fl.life * 30, '900 18px system-ui, sans-serif', fl.col, 'center');
    }
    g.globalAlpha = 1;
    if (r.act === 0 && r.fight === 0 && r.turn === 0 && phase === 'idle' && r.phase === 'battle') {
      g.fillStyle = 'rgba(0,0,0,0.6)';
      roundRectPath(g, 16, 172, W - 32, 36, 10);
      g.fill();
      text(g, S.hint, W / 2, 190, '700 10.5px system-ui, sans-serif', '#fef3c7', 'center', W - 44);
    }
    // Overlays.
    if (r.phase === 'won' && winInfo) {
      g.fillStyle = 'rgba(12,10,9,0.75)';
      g.fillRect(0, 0, W, H);
      text(g, S.victory, W / 2, 270, '900 30px system-ui, sans-serif', '#fde047', 'center');
      text(g, S.loot(winInfo.xp, winInfo.gold), W / 2, 312, '700 15px system-ui, sans-serif', '#fef3c7', 'center');
      if (winInfo.up) text(g, S.levelUp(r.hero.lv), W / 2, 346, '800 15px system-ui, sans-serif', '#86efac', 'center');
    } else if (r.phase === 'shop') {
      g.fillStyle = 'rgba(12,10,9,0.92)';
      g.fillRect(0, 0, W, H);
      text(g, S.shop, W / 2, 82, '900 21px system-ui, sans-serif', '#fbbf24', 'center');
      text(g, `${S.gold(r.hero.gold)} · ${S.lv(r.hero.lv)} · ${r.hero.hp}/${r.hero.max}`, W / 2, 110, '700 13px system-ui, sans-serif', '#e7e5e4', 'center');
    } else if (r.phase === 'over' || r.phase === 'done') {
      g.fillStyle = 'rgba(12,10,9,0.78)';
      g.fillRect(0, 0, W, H);
      text(g, r.phase === 'done' ? S.done : S.over, W / 2, 300, '900 22px system-ui, sans-serif', r.phase === 'done' ? '#fde047' : '#fca5a5', 'center', W - 30);
    }
    btns.forEach((b, i) => drawBtn(g, b, i));
  };

  const update = (dt: number) => {
    time += dt;
    hitFlash = Math.max(0, hitFlash - dt);
    hurtFlash = Math.max(0, hurtFlash - dt);
    lunge = Math.max(0, lunge - dt * 3);
    shake = Math.max(0, shake - dt * 3);
    for (const fl of floats) fl.life += dt * 1.1;
    floats = floats.filter((fl) => fl.life < 1);
    for (const p of parts) {
      p.life += dt;
      if (p.tx >= 0 && p.life > 0.15) {
        p.x += (p.tx - p.x) * Math.min(1, dt * 9);
        p.y += (p.ty - p.y) * Math.min(1, dt * 9);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 400 * dt;
      }
    }
    parts = parts.filter((p) => p.life < 0.7);
    // Offsets ease back to zero.
    let moving = false;
    for (const [id, o] of offs) {
      if (o.lin) {
        const d = Math.hypot(o.x, o.y);
        const step = 420 * dt;
        if (d <= step) offs.delete(id);
        else {
          o.x -= (o.x / d) * step;
          o.y -= (o.y / d) * step;
          moving = true;
        }
      } else {
        o.vy += 2600 * dt;
        o.y = Math.min(0, o.y + o.vy * dt);
        if (o.y >= 0) offs.delete(id);
        else moving = true;
      }
    }
    pt += dt;
    if (phase === 'swap' && !moving) doClear();
    else if (phase === 'unswap' && !moving) phase = 'idle';
    else if (phase === 'clear' && pt > 0.22) doFall();
    else if (phase === 'fall' && !moving) doClear();
    else if (phase === 'enemy' && pt > 0.45) phase = 'idle';
    status();
    if ((r.phase === 'over' || r.phase === 'done') && endT < 0) {
      endT = 0;
      writeJSON(key(), null);
    }
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Run | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.board) && saved.board.length === N * N && saved.phase !== 'over' && saved.phase !== 'done') {
      r = saved;
      ctx.onContinue?.(r.act + 1);
    } else {
      const snap = ctx.stage?.().data as Run | null | undefined;
      r = snap && Array.isArray(snap.board) && snap.board.length === N * N && snap.phase === 'shop' ? snap : createRun(Date.now(), diff());
      writeJSON(k, null);
    }
    offs = new Map();
    phase = 'idle';
    sel = -1;
    floats = [];
    parts = [];
    winInfo = r.phase === 'won' ? { xp: 0, gold: 0, up: false } : null;
    endT = -1;
    ended = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __shard: () => r });

  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - BX) / TS);
    const rr = Math.floor((y - BY) / TS);
    return c >= 0 && rr >= 0 && c < N && rr < N ? rr * N + c : -1;
  };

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
      if (btns.length) {
        if (a.type === 'pointer' && a.phase === 'down') {
          kb = false;
          const i = btns.findIndex((b) => a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h);
          if (i >= 0 && !btns[i]!.off) btns[i]!.on();
        } else if (a.type === 'direction' && a.pressed) {
          kb = true;
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? btns.length - 1 : 1)) % btns.length;
        } else if (a.type === 'primary') {
          const b = btns[focus];
          if (b && !b.off) b.on();
        }
        return;
      }
      if (r.phase !== 'battle') return;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          if (a.x >= 214 && a.y >= 246 && a.y <= 292) return castBlaze();
          const i = cellAt(a.x, a.y);
          if (i < 0) return;
          if (sel >= 0 && adjacent(sel, i)) return startSwap(sel, i);
          downAt = { i, x: a.x, y: a.y };
          sel = i;
        } else if (a.phase === 'move' && downAt) {
          const dx = a.x - downAt.x;
          const dy = a.y - downAt.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) > TS * 0.45) {
            const i = downAt.i;
            const j = Math.abs(dx) > Math.abs(dy) ? i + Math.sign(dx) : i + Math.sign(dy) * N;
            downAt = null;
            if (j >= 0 && j < N * N && adjacent(i, j)) startSwap(i, j);
          }
        } else if (a.phase === 'up') downAt = null;
      } else if (a.type === 'direction' && a.pressed) {
        kb = true;
        const d = { up: -N, down: N, left: -1, right: 1 }[a.dir];
        const j = cursor + d;
        if (j < 0 || j >= N * N || !adjacent(cursor, j)) return;
        if (sel === cursor) startSwap(cursor, j);
        cursor = j;
      } else if (a.type === 'primary') {
        kb = true;
        sel = sel === cursor ? -1 : cursor;
      } else if (a.type === 'key') castBlaze();
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
