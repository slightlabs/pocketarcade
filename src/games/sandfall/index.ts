import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { hit, nextFocus, text, type Btn } from '../shared/ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  bloomed, brush, dig, DIRT, draw, EMPTY, emptyWorld, FIRE, GH, GLASS, GW, inkOf, JAR, LAVA, LEVELS, lost, makeWorld, newProgress, pack, parFor, PER_WORLD, PLANK, PLANT, put, ROCK, SAND, solution, sow, starsFor, STEAM, step, totalStars, unlocked, unpack, WATER, WOOD, won, WORLDS,
  type Progress, type World,
} from './logic';

const W = 360;
const H = 640;
const CELL = W / GW;
const TOP = 44;
const BOTTOM = TOP + GH * CELL;
const SAVE = 'sandfall:progress';
const BOX = 'sandfall:sandbox';
const FONT = 'system-ui, sans-serif';

/** Two shades per material; each cell keeps its own mix, which gives the grain. */
const SHADES: Record<number, [number[], number[]]> = {
  [EMPTY]: [[17, 22, 40], [20, 26, 46]],
  [ROCK]: [[88, 92, 108], [116, 120, 136]],
  [DIRT]: [[104, 68, 38], [130, 88, 50]],
  [SAND]: [[226, 186, 88], [250, 220, 130]],
  [WATER]: [[38, 110, 225], [72, 150, 250]],
  [LAVA]: [[230, 60, 10], [255, 130, 30]],
  [WOOD]: [[122, 78, 36], [172, 120, 60]],
  [FIRE]: [[255, 120, 20], [255, 235, 90]],
  [PLANT]: [[34, 150, 60], [80, 210, 100]],
  [STEAM]: [[120, 135, 160], [165, 180, 200]],
  [PLANK]: [[215, 140, 70], [240, 175, 105]],
  [GLASS]: [[170, 225, 245], [205, 245, 255]],
};
const COLOUR = (m: number) => `rgb(${SHADES[m]![1].join()})`;
const MATS = [
  ['sand', SAND],
  ['water', WATER],
  ['lava', LAVA],
  ['fire', FIRE],
  ['wood', WOOD],
  ['seed', PLANT],
  ['dirt', DIRT],
  ['rock', ROCK],
  ['plank', PLANK],
  ['erase', EMPTY],
] as const;
/** Letters drawn on jars so they can be told apart without colour. */
const DROP: Record<number, string> = { [SAND]: '⁘', [WATER]: '≈', [LAVA]: '▲' };

interface Hot extends Btn {
  id: string;
  label: string;
  on: () => void;
  off?: boolean;
  fill?: string;
  picked?: boolean;
  bare?: boolean;
}

export default function createSandfall(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let pr: Progress = newProgress();
  let screen: 'map' | 'play' | 'box' = 'map';
  let lv = 0;
  let w: World = makeWorld(0);
  let par = 1;
  let tool: 'dig' | 'draw' = 'dig';
  let mat: (typeof MATS)[number] = MATS[0];
  let hint = 0;
  let wonT = -1;
  let stars = 0;
  let worldDone = false;
  let deadT = 0;
  let toast = { text: '', t: 0 };
  let tipT = 0;
  let time = 0;
  let ended = false;
  let focus = 'next';
  let kb = false;
  /** The last point of the stroke being drawn, in cells. */
  let pen: { x: number; y: number } | null = null;
  let pressed: string | null = null;
  const cursor = { x: GW / 2, y: GH / 2 };
  const held = new Set<Direction>();
  let spaceDown = false;
  let lastStatus = '';
  let got = 0;
  let plinkT = 0;
  const snd = () => ctx.settings.sound;

  const art = document.createElement('canvas');
  art.width = GW;
  art.height = GH;
  const ag = art.getContext('2d');
  const img = ag?.createImageData(GW, GH);
  const grain = Float32Array.from({ length: GW * GH }, (_, i) => ((i * 7919) % 101) / 100);

  const say = (s: string, t = 2.6) => (toast = { text: s, t });
  const score = () => totalStars(pr) * 10;
  const save = () => {
    writeJSON(SAVE, pr);
    if (screen === 'box') writeJSON(BOX, pack(w));
  };
  const status = () => {
    ctx.onScore(score());
    const st = screen === 'box' ? S.sandbox : S.status(lv + 1, totalStars(pr));
    if (st !== lastStatus) ctx.onStatus?.((lastStatus = st));
  };
  const restart = () => {
    w = makeWorld(lv);
    wonT = -1;
    deadT = 0;
    pen = null;
    got = 0;
    tipT = 7;
  };
  const open = (n: number) => {
    lv = n;
    pr.current = n;
    par = parFor(n);
    hint = 0;
    toast.t = 0;
    tool = inkOf(n) ? 'draw' : 'dig';
    screen = 'play';
    focus = 'restart';
    cursor.x = GW / 2;
    cursor.y = GH / 3;
    restart();
    save();
  };
  const openBox = () => {
    screen = 'box';
    w = unpack(readJSON<unknown>(BOX, null)) ?? emptyWorld(7);
    wonT = -1;
    deadT = 0;
    pen = null;
    toast.t = 0;
  };
  const toMap = () => {
    save();
    screen = 'map';
    toast.t = 0;
    focus = `lv${pr.current}`;
  };
  const finishWorld = () => {
    if (ended) return;
    ended = true;
    ctx.onShareText?.(S.share(totalStars(pr), pr.stars.filter((s) => s > 0).length));
    pr.current = Math.min(LEVELS - 1, lv + 1);
    toMap();
    loop.stop();
    render();
    ctx.onGameOver(score());
  };
  const win = () => {
    wonT = 0;
    pen = null;
    stars = starsFor(w.spent, par);
    const first = pr.stars[lv] === 0;
    pr.stars[lv] = Math.max(pr.stars[lv]!, stars);
    const from = Math.floor(lv / PER_WORLD) * PER_WORLD;
    worldDone = first && pr.stars.slice(from, from + PER_WORLD).every((s) => s > 0);
    focus = 'next';
    haptic(ctx.settings.vibration, [20, 40, 20]);
    [523, 659, 784].forEach((f) => beep(snd(), f, 350, 'triangle', 0.04));
    save();
  };

  /** Use the current tool along a line, in cells. */
  const stroke = (x0: number, y0: number, x1: number, y1: number) => {
    if (screen === 'box') {
      const m = mat[1];
      if (m === PLANT) {
        if (x0 !== x1 || y0 !== y1) return;
        if (!sow(w, Math.floor(x1), Math.floor(y1)) && w.plants.length >= 24) say(S.full);
        return;
      }
      const r = m === PLANK || m === WOOD || m === ROCK ? 1.4 : m === EMPTY ? 4 : 2.6;
      brush(x0, y0, x1, y1, r, (i) => {
        const c = w.cells[i];
        if (m === EMPTY) put(w, i, EMPTY);
        // Loose stuff is sprinkled, so it pours rather than landing as a block.
        else if ((c === EMPTY || c === STEAM) && (m === DIRT || r < 2 || w.rng() < 0.35)) put(w, i, m);
      });
      return;
    }
    if (tool === 'dig') {
      if (dig(w, x0, y0, x1, y1) && plinkT <= 0) {
        beep(snd(), 110 + Math.random() * 40, 30, 'triangle', 0.03);
        plinkT = 0.06;
      }
    } else if (!draw(w, x0, y0, x1, y1, inkOf(lv)) && w.ink >= inkOf(lv) && toast.t <= 0) say(S.noInk);
  };

  const buttons = (): Hot[] => {
    const out: Hot[] = [];
    const add = (id: string, x: number, y: number, bw: number, h: number, label: string, on: () => void, more: Partial<Hot> = {}) => out.push({ id, x, y, w: bw, h, label, on, ...more });
    if (screen === 'map') {
      for (let n = 0; n < LEVELS; n++) {
        const k = n % PER_WORLD;
        add(`lv${n}`, 12 + (k % 8) * 42.5, 62 + Math.floor(n / PER_WORLD) * 98, 39, 56, String(n + 1), () => (unlocked(pr, n) ? open(n) : say(S.locked)), { bare: true });
      }
      add('box', 12, H - 62, W - 24, 48, `⁘ ${S.sandbox}`, openBox, { fill: '#b45309' });
      return out;
    }
    if (screen === 'box') {
      MATS.forEach((m, i) => add(m[0], 6 + (i % 5) * 70, BOTTOM + 6 + Math.floor(i / 5) * 36, 66, 32, S.mats[m[0]]!, () => (mat = m), { bare: true }));
      add('map', 8, 4, 92, 36, S.map, toMap);
      add('clear', W - 100, 4, 92, 36, S.clear, () => {
        w = emptyWorld(7);
        save();
      });
      return out;
    }
    if (wonT >= 0) {
      const last = worldDone || lv === LEVELS - 1;
      add('next', 60, 372, W - 120, 52, last ? S.finish : S.next, () => (last ? finishWorld() : open(lv + 1)), { fill: '#16a34a' });
      add('again', 60, 434, W - 120, 46, stars < 3 ? S.better : S.again, restart);
      return out;
    }
    const y = BOTTOM + 14;
    if (inkOf(lv)) {
      add('dig', 8, y, 168, 42, S.dig, () => (tool = 'dig'), { picked: tool === 'dig' });
      add('draw', 184, y, 168, 42, S.plank(inkOf(lv) - w.ink), () => (tool = 'draw'), { picked: tool === 'draw' });
    }
    const y2 = inkOf(lv) ? y + 48 : y + 20;
    add('map', 8, y2, 108, 46, S.map, toMap);
    add('hint', 126, y2, 108, 46, S.hint, () => (hint = Math.min(solution(lv).length, hint + 1)));
    add('restart', 244, y2, 108, 46, S.restart, restart);
    return out;
  };

  // ---- drawing -------------------------------------------------------------
  type G = CanvasRenderingContext2D;
  const box = (g: G, x: number, y: number, bw: number, h: number, r: number, fill: string, edge?: string, lw = 1.5) => {
    g.fillStyle = fill;
    roundRectPath(g, x, y, bw, h, r);
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = lw;
      g.stroke();
    }
  };
  const fit = (g: G, s: string, x: number, y: number, max: number, px: number, col: string, weight = 800) => {
    g.font = `${weight} ${px}px ${FONT}`;
    const m = g.measureText(s).width;
    text(g, s, x, y, `${weight} ${m > max ? Math.max(9, (px * max) / m) : px}px ${FONT}`, col);
  };

  const drawWorld = (g: G) => {
    if (!ag || !img) return;
    const d = img.data;
    const flicker = ctx.settings.reducedMotion ? 0 : Math.floor(time * 12);
    for (let i = 0; i < w.cells.length; i++) {
      const m = w.cells[i]!;
      const [a, b] = SHADES[m]!;
      const live = m === FIRE || m === LAVA || m === WATER;
      const t = live ? grain[(i * 3 + flicker * (m === FIRE ? 37 : 5)) % grain.length]! : grain[i]!;
      d[i * 4] = a[0]! + (b[0]! - a[0]!) * t;
      d[i * 4 + 1] = a[1]! + (b[1]! - a[1]!) * t;
      d[i * 4 + 2] = a[2]! + (b[2]! - a[2]!) * t;
      d[i * 4 + 3] = 255;
    }
    ag.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(art, 0, TOP, W, GH * CELL);
    for (const j of w.jars) {
      const x = j.x * CELL;
      const y = TOP + j.y * CELL;
      const full = (JAR - 2) * CELL;
      const f = (j.got / j.need) * full;
      g.fillStyle = COLOUR(j.mat);
      g.globalAlpha = 0.85;
      g.fillRect(x + CELL, y + CELL + full - f, full, f);
      g.globalAlpha = 1;
      const ok = j.got >= j.need;
      box(g, x + 6, y + 13, 36, 20, 6, 'rgba(8,12,26,0.8)', COLOUR(j.mat));
      text(g, ok ? '✓' : `${DROP[j.mat]} ${j.need - j.got}`, x + 24, y + 24, `800 ${ok ? 15 : 12}px ${FONT}`, ok ? '#86efac' : '#fff');
    }
    for (const p of w.plants) {
      const x = (p.x + 0.5) * CELL;
      const tipY = TOP + (p.y - p.h + 0.5) * CELL;
      if (!p.dead) {
        g.strokeStyle = '#4ade80';
        g.lineWidth = 3;
        for (let k = 4; k < p.h; k += 5) {
          const s = k % 2 ? 1 : -1;
          const y = TOP + (p.y - k) * CELL;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + s * 7, y - 1, x + s * 10, y - 7);
          g.stroke();
        }
      }
      if (bloomed(p)) {
        g.fillStyle = '#f9a8d4';
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.3;
          g.beginPath();
          g.arc(x + Math.cos(a) * 7, tipY + Math.sin(a) * 7, 5, 0, 7);
          g.fill();
        }
        g.fillStyle = '#facc15';
        g.beginPath();
        g.arc(x, tipY, 5, 0, 7);
        g.fill();
      } else if (screen === 'play') {
        // Where it wants to reach: a little sun.
        const y = TOP + (p.y - p.need + 0.5) * CELL;
        text(g, '☀', x, y, `800 22px ${FONT}`, p.dead ? '#64748b' : '#fde047');
        box(g, x - 8, TOP + (p.y + 1) * CELL, 16, 6, 3, '#4ade80');
      }
    }
  };

  const drawHint = (g: G) => {
    const s = solution(lv)[hint - 1];
    if (!s) return;
    g.strokeStyle = s.tool === 'dig' ? '#fef08a' : '#fdba74';
    g.lineWidth = 3;
    g.setLineDash([7, 7]);
    g.lineDashOffset = ctx.settings.reducedMotion ? 0 : -time * 22;
    g.beginPath();
    for (const [x, y] of s.points) g.lineTo((x + 0.5) * CELL, TOP + (y + 0.5) * CELL);
    g.stroke();
    g.setLineDash([]);
    const [x, y] = s.points[0]!;
    box(g, (x + 0.5) * CELL - 10, TOP + (y + 0.5) * CELL - 10, 20, 20, 10, '#1e293b', '#fef08a');
    text(g, String(hint), (x + 0.5) * CELL, TOP + (y + 0.5) * CELL + 1, `800 12px ${FONT}`, '#fff');
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#3b2a1a');
    bg.addColorStop(1, '#17100a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const list = buttons();
    if (screen === 'map') {
      fit(g, `★ ${totalStars(pr)}/${LEVELS * 3}`, W / 2, 22, 200, 16, '#fde047');
      for (let k = 0; k < WORLDS; k++) text(g, `${k + 1} · ${S.worlds[k]!}`, 14, 50 + k * 98, `800 14px ${FONT}`, '#fef3c7', 'left');
      for (const b of list) {
        if (!b.id.startsWith('lv')) continue;
        const n = Number(b.id.slice(2));
        const can = unlocked(pr, n);
        const st = pr.stars[n]!;
        box(g, b.x, b.y, b.w, b.h, 9, st ? '#92400e' : can ? '#b45309' : '#33261a', n === pr.current ? '#fde047' : 'rgba(255,255,255,0.18)', n === pr.current ? 3 : 1);
        text(g, can ? b.label : '🔒', b.x + b.w / 2, b.y + (st ? 20 : b.h / 2), `800 ${can ? 16 : 13}px ${FONT}`, '#fff');
        if (st) text(g, '★'.repeat(st) + '☆'.repeat(3 - st), b.x + b.w / 2, b.y + 42, `700 10px ${FONT}`, '#fde047');
      }
    } else {
      drawWorld(g);
      if (screen === 'box') {
        fit(g, S.sandbox, W / 2, 23, 140, 17, '#fff');
        for (const m of MATS) {
          const b = list.find((x) => x.id === m[0])!;
          box(g, b.x, b.y, b.w, b.h, 8, '#2a1e14', mat === m ? '#fde047' : 'rgba(255,255,255,0.25)', mat === m ? 3 : 1);
          if (m[1] !== EMPTY) box(g, b.x + 5, b.y + 9, 14, 14, 3, COLOUR(m[1]), 'rgba(255,255,255,0.4)', 1);
          else text(g, '✕', b.x + 12, b.y + 17, `800 13px ${FONT}`, '#fca5a5');
          fit(g, b.label, b.x + 42, b.y + 17, 40, 11.5, '#fff', 700);
        }
      } else {
        fit(g, S.level(lv + 1), 60, 23, 110, 17, '#fff');
        fit(g, S.effort(w.spent, par), W - 100, 23, 185, 13, w.spent <= par ? '#fde047' : '#fdba74');
        if (hint && wonT < 0) drawHint(g);
        const tip = S.tips[lv];
        if (tip && tipT > 0 && wonT < 0 && toast.t <= 0) {
          g.globalAlpha = Math.min(1, tipT);
          box(g, 12, TOP + 8, W - 24, 30, 9, 'rgba(12,8,4,0.9)', '#fde047', 1);
          fit(g, tip, W / 2, TOP + 24, W - 40, 12.5, '#fff', 700);
          g.globalAlpha = 1;
        }
      }
      if (kb && wonT < 0) {
        const x = cursor.x * CELL;
        const y = TOP + cursor.y * CELL;
        g.strokeStyle = '#fff';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 11, 0, 7);
        g.moveTo(x - 16, y);
        g.lineTo(x + 16, y);
        g.moveTo(x, y - 16);
        g.lineTo(x, y + 16);
        g.stroke();
      }
      if (wonT >= 0) {
        g.fillStyle = `rgba(10,6,3,${Math.min(0.65, wonT * 1.5)})`;
        g.fillRect(0, 0, W, H);
        box(g, 36, 206, W - 72, 294, 18, '#3b2a1a', '#fde047', 2);
        fit(g, S.solved, W / 2, 242, W - 100, 24, '#fff');
        for (let k = 0; k < 3; k++) text(g, k < stars ? '★' : '☆', W / 2 + (k - 1) * 52, 290, `900 42px ${FONT}`, k < stars ? '#fde047' : '#78593c');
        fit(g, S.effort(w.spent, par), W / 2, 340, W - 100, 15, '#fef3c7');
      }
    }
    for (const b of list) {
      if (!b.bare) {
        box(g, b.x, b.y, b.w, b.h, 11, b.picked ? '#92400e' : (b.fill ?? '#4a3522'), b.picked ? '#fde047' : 'rgba(255,255,255,0.25)', b.picked ? 3 : 1.5);
        fit(g, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 10, 15, '#fff');
      }
      if (kb && b.id === focus && (screen === 'map' || wonT >= 0)) {
        g.strokeStyle = '#fff';
        g.lineWidth = 3;
        roundRectPath(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 11);
        g.stroke();
      }
    }
    if (toast.t > 0) {
      box(g, 24, 486, W - 48, 34, 10, 'rgba(12,8,4,0.95)', '#fde047');
      fit(g, toast.text, W / 2, 504, W - 66, 13.5, '#fff', 700);
    }
  };

  // ---- time ----------------------------------------------------------------
  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    plinkT -= dt;
    if (screen === 'map') return status();
    tipT = Math.max(0, tipT - dt);
    if (held.size && wonT < 0) {
      const { x, y } = cursor;
      const v = 34 * dt;
      if (held.has('left')) cursor.x -= v;
      if (held.has('right')) cursor.x += v;
      if (held.has('up')) cursor.y -= v;
      if (held.has('down')) cursor.y += v;
      cursor.x = Math.max(0, Math.min(GW - 1, cursor.x));
      cursor.y = Math.max(0, Math.min(GH - 1, cursor.y));
      if (spaceDown) stroke(x, y, cursor.x, cursor.y);
    }
    // Keep pouring while a sandbox brush is held still.
    if (screen === 'box' && pen && mat[1] !== PLANT) stroke(pen.x, pen.y, pen.x, pen.y);
    if (screen === 'box' && spaceDown && !held.size && mat[1] !== PLANT) stroke(cursor.x, cursor.y, cursor.x, cursor.y);
    step(w);
    if (screen === 'play') {
      if (wonT >= 0) wonT += dt;
      else if (won(w)) win();
      else if (deadT > 0) {
        deadT -= dt;
        if (deadT <= 0) restart();
      } else if (lost(w)) {
        deadT = 2;
        say(S.burnt, 2.4);
        beep(snd(), 130, 300, 'sawtooth', 0.04);
      }
      const now = w.jars.reduce((a, j) => a + j.got, 0);
      if (now > got && plinkT <= 0) {
        const need = w.jars.reduce((a, j) => a + j.need, 0);
        beep(snd(), 300 + (now / need) * 500, 35, 'sine', 0.025);
        plinkT = 0.07;
      }
      got = now;
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    if (screen === 'box') save();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = readJSON<Progress | null>(SAVE, null);
    pr = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS && saved.current >= 0 && saved.current < LEVELS ? saved : newProgress();
    screen = 'map';
    lv = pr.current;
    focus = `lv${lv}`;
    ended = false;
    worldDone = false;
    wonT = -1;
    toast.t = 0;
    lastStatus = '';
    release();
    status();
    render();
  };
  function release() {
    pen = null;
    pressed = null;
    spaceDown = false;
    held.clear();
  }
  reset();

  const press = (id: string) => {
    const b = buttons().find((x) => x.id === id);
    if (!b) return;
    beep(snd(), 520, 25, 'triangle', 0.025);
    b.on();
    const now = buttons();
    if (!now.some((x) => x.id === focus)) focus = now[0]!.id;
  };
  const canDraw = () => screen !== 'map' && wonT < 0 && deadT <= 0;

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      release();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        const cx = a.x / CELL - 0.5;
        const cy = (a.y - TOP) / CELL - 0.5;
        if (a.phase === 'down') {
          const b = buttons().find((x) => hit(x, a.x, a.y));
          pressed = b?.id ?? null;
          if (b || !canDraw() || a.y < TOP || a.y > BOTTOM) return;
          pen = { x: cx, y: cy };
          stroke(cx, cy, cx, cy);
        } else if (a.phase === 'move') {
          if (!pen || !canDraw()) return;
          stroke(pen.x, pen.y, cx, cy);
          pen = { x: cx, y: cy };
        } else {
          pen = null;
          const id = pressed;
          pressed = null;
          const b = id && buttons().find((x) => x.id === id);
          if (b && hit(b, a.x, a.y)) press(b.id);
        }
        return;
      }
      if (a.type === 'direction') {
        if (!a.pressed) return void held.delete(a.dir);
        kb = true;
        if (canDraw()) held.add(a.dir);
        else {
          const list = buttons();
          focus = list[nextFocus(list, Math.max(0, list.findIndex((b) => b.id === focus)), a.dir)]!.id;
        }
      } else if (a.type === 'primary') {
        kb = true;
        if (!canDraw()) return press(focus);
        spaceDown = true;
        stroke(cursor.x, cursor.y, cursor.x, cursor.y);
      } else if (a.type === 'primaryUp') spaceDown = false;
      else if (a.type === 'digit' && screen === 'box') mat = MATS[(a.value + 9) % 10]!;
      else if (a.type === 'digit' && a.value === 0 && screen === 'play') press('map');
      else if (a.type === 'key' && canDraw()) {
        if (a.key === 'e') press(screen === 'box' ? 'map' : 'restart');
        else if (screen === 'box') mat = MATS[(MATS.indexOf(mat) + 1) % MATS.length]!;
        else if (inkOf(lv)) tool = tool === 'dig' ? 'draw' : 'dig';
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
