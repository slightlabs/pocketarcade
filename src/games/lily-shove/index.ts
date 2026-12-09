import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  CHAPTER,
  DIR_INDEX,
  LEVELS,
  move,
  newProgress,
  path,
  restart,
  score,
  stars,
  start,
  totalStars,
  undo,
  unlocked,
  type Play,
  type Progress,
} from './logic';

export const W = 360;
export const H = 640;
const PROGRESS = 'lily-shove:progress';
const PLAY = 'lily-shove:play';
const BOARD_TOP = 76;
const BOARD_H = 470;

interface Btn { x: number; y: number; w: number; h: number; label: string; on: () => void; off?: boolean; main?: boolean }

export default function createLilyShove(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let pr: Progress = newProgress();
  let p: Play | null = null;
  let screen: 'map' | 'play' = 'map';
  let chapter = 0;
  let restored = false;
  let queue: number[] = [];
  let stepT = 0;
  let anim = 1;
  let from = { player: 0, boxes: [] as number[] };
  let facing = 0;
  let time = 0;
  let winT = -1;
  let newStars = 0;
  let toast = { text: '', t: 0 };
  let btns: Btn[] = [];
  let focus = 0;
  let kb = false;
  let down: { x: number; y: number } | null = null;
  let ended = false;
  let lastStatus = '';
  let sparkles: { x: number; y: number; life: number; vx: number; vy: number; col: string }[] = [];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const say = (text: string, t = 1.6) => (toast = { text, t });
  const saveAll = () => {
    writeJSON(PROGRESS, pr);
    writeJSON(PLAY, p && screen === 'play' && !p.won ? { lv: p.lv, boxes: p.boxes, player: p.player, moves: p.moves, pushes: p.pushes } : null);
  };
  const status = () => {
    ctx.onScore(score(pr));
    const st = S.status((p?.lv ?? pr.current) + 1, totalStars(pr));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const geom = () => {
    if (!p) return { ts: 40, ox: 0, oy: 0 };
    const { w, h } = p.level;
    const ts = Math.floor(Math.min((W - 16) / w, BOARD_H / h));
    return { ts, ox: Math.floor((W - ts * w) / 2), oy: BOARD_TOP + Math.floor((BOARD_H - ts * h) / 2) };
  };

  const open = (lv: number) => {
    p = start(lv);
    pr.current = lv;
    screen = 'play';
    queue = [];
    anim = 1;
    winT = -1;
    facing = 2;
    focus = 0;
    from = { player: p.player, boxes: p.boxes.slice() };
    saveAll();
  };

  const doMove = (dir: number): boolean => {
    if (!p || p.won) return false;
    const before = { player: p.player, boxes: p.boxes.slice() };
    const res = move(p, dir);
    facing = dir;
    if (!res) {
      queue = [];
      return false;
    }
    from = before;
    anim = 0;
    if (res === 'push') {
      beep(snd(), 180, 60, 'triangle', 0.04);
      const onPad = p.boxes.some((b, i) => b !== before.boxes[i] && p!.level.goals.includes(b));
      if (onPad) {
        beep(snd(), 880, 90, 'sine', 0.04);
        haptic(ctx.settings.vibration, 12);
      }
    } else beep(snd(), 520 + Math.random() * 60, 25, 'sine', 0.02);
    if (p.won) win();
    else saveAll();
    return true;
  };

  const win = () => {
    if (!p) return;
    const st = stars(p);
    newStars = st;
    const first = pr.stars[p.lv] === 0;
    pr.stars[p.lv] = Math.max(pr.stars[p.lv]!, st);
    winT = 0;
    queue = [];
    focus = 0;
    for (let k = 0; k < 4; k++) beep(snd(), 660 + k * 165, 120, 'triangle', 0.05);
    haptic(ctx.settings.vibration, [20, 40, 20]);
    const { ts, ox, oy } = geom();
    for (const b of p.boxes) {
      const x = ox + (b % p.level.w) * ts + ts / 2;
      const y = oy + Math.floor(b / p.level.w) * ts + ts / 2;
      for (let k = 0; k < (rm() ? 3 : 14); k++) {
        const a = Math.random() * Math.PI * 2;
        sparkles.push({ x, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 - 40, life: 0, col: ['#fde047', '#f9a8d4', '#86efac'][k % 3]! });
      }
    }
    // A first finish on a chapter's last level closes the chapter.
    chapterDone = first && (p.lv + 1) % CHAPTER === 0;
    saveAll();
  };
  let chapterDone = false;

  const finishChapter = () => {
    if (ended) return;
    ended = true;
    const done = pr.stars.filter((s) => s > 0).length;
    ctx.onShareText?.(S.share(totalStars(pr), done));
    screen = 'map';
    chapter = Math.min(LEVELS / CHAPTER - 1, Math.floor((p?.lv ?? 0) / CHAPTER) + 1);
    pr.current = Math.min(LEVELS - 1, (p?.lv ?? 0) + 1);
    p = null;
    saveAll();
    loop.stop();
    render();
    ctx.onGameOver(score(pr));
  };

  // ---- drawing ---------------------------------------------------------

  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y, max);
  };

  const pond = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#14532d');
    bg.addColorStop(1, '#052e16');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(134,239,172,0.07)';
    g.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) {
      const x = (k * 113) % W;
      const y = (k * 191) % H;
      const rr = 14 + ((time * 10 + k * 9) % 40);
      g.beginPath();
      g.ellipse(x, y, rr, rr * 0.45, 0, 0, Math.PI * 2);
      g.stroke();
    }
  };

  const crate = (g: CanvasRenderingContext2D, x: number, y: number, s: number, home: boolean) => {
    const m = s * 0.1;
    g.fillStyle = 'rgba(0,0,0,0.3)';
    roundRectPath(g, x + m + 2, y + m + 4, s - m * 2, s - m * 2, s * 0.12);
    g.fill();
    if (home) {
      g.fillStyle = `rgba(134,239,172,${0.35 + 0.15 * Math.sin(time * 4)})`;
      roundRectPath(g, x + m - 3, y + m - 3, s - m * 2 + 6, s - m * 2 + 6, s * 0.16);
      g.fill();
    }
    g.fillStyle = home ? '#a3e635' : '#c2853f';
    roundRectPath(g, x + m, y + m, s - m * 2, s - m * 2, s * 0.12);
    g.fill();
    g.strokeStyle = home ? '#3f6212' : '#7c4a1e';
    g.lineWidth = Math.max(1.5, s * 0.05);
    roundRectPath(g, x + m, y + m, s - m * 2, s - m * 2, s * 0.12);
    g.stroke();
    g.beginPath();
    g.moveTo(x + m * 1.6, y + m * 1.6);
    g.lineTo(x + s - m * 1.6, y + s - m * 1.6);
    g.moveTo(x + s - m * 1.6, y + m * 1.6);
    g.lineTo(x + m * 1.6, y + s - m * 1.6);
    g.stroke();
    if (home) {
      g.fillStyle = '#fbcfe8';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + time;
        g.beginPath();
        g.arc(x + s / 2 + Math.cos(a) * s * 0.09, y + s / 2 + Math.sin(a) * s * 0.09, s * 0.07, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#fde047';
      g.beginPath();
      g.arc(x + s / 2, y + s / 2, s * 0.05, 0, Math.PI * 2);
      g.fill();
    }
  };

  const frog = (g: CanvasRenderingContext2D, x: number, y: number, s: number, hop: number) => {
    const cx = x + s / 2;
    const cy = y + s / 2 - hop * s * 0.18;
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.ellipse(x + s / 2, y + s * 0.72, s * 0.3 * (1 - hop * 0.3), s * 0.1, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.translate(cx, cy);
    g.rotate([0, Math.PI / 2, Math.PI, -Math.PI / 2][facing]!);
    const r = s * 0.32;
    g.fillStyle = '#15803d';
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.ellipse(sx * r * 0.85, r * 0.55, r * 0.35, r * 0.22, sx * 0.6, 0, Math.PI * 2);
      g.fill();
    }
    const bg = g.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
    bg.addColorStop(0, '#86efac');
    bg.addColorStop(1, '#16a34a');
    g.fillStyle = bg;
    g.beginPath();
    g.ellipse(0, 0, r * 0.82, r, 0, 0, Math.PI * 2);
    g.fill();
    for (const sx of [-1, 1]) {
      g.fillStyle = '#f0fdf4';
      g.beginPath();
      g.arc(sx * r * 0.45, -r * 0.7, r * 0.28, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#052e16';
      g.beginPath();
      g.arc(sx * r * 0.45, -r * 0.78, r * 0.13, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#fda4af';
    g.beginPath();
    g.arc(-r * 0.3, -r * 0.2, r * 0.1, 0, Math.PI * 2);
    g.arc(r * 0.3, -r * 0.2, r * 0.1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  const drawBoard = (g: CanvasRenderingContext2D) => {
    if (!p) return;
    const { w, h, cells, goals } = p.level;
    const { ts, ox, oy } = geom();
    const pos = (i: number) => [ox + (i % w) * ts, oy + Math.floor(i / w) * ts] as const;
    for (let i = 0; i < w * h; i++) {
      const [x, y] = pos(i);
      if (cells[i] === 0) {
        g.fillStyle = ((i % w) + Math.floor(i / w)) % 2 ? '#65a30d' : '#6fb019';
        g.fillRect(x, y, ts, ts);
      }
    }
    for (let i = 0; i < w * h; i++) {
      if (cells[i] !== 1) continue;
      // Only draw hedges that touch the floor; the rest stays pond.
      const near = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1].some((o) => {
        const j = i + o;
        const sameRowish = Math.abs((j % w) - (i % w)) <= 1;
        return j >= 0 && j < w * h && sameRowish && cells[j] === 0;
      });
      if (!near) continue;
      const [x, y] = pos(i);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      roundRectPath(g, x + 1, y + 3, ts - 2, ts - 2, ts * 0.3);
      g.fill();
      const hg = g.createRadialGradient(x + ts * 0.35, y + ts * 0.3, 1, x + ts / 2, y + ts / 2, ts * 0.7);
      hg.addColorStop(0, '#4d7c0f');
      hg.addColorStop(1, '#1a2e05');
      g.fillStyle = hg;
      roundRectPath(g, x + 1, y + 1, ts - 2, ts - 2, ts * 0.3);
      g.fill();
      g.fillStyle = 'rgba(190,242,100,0.25)';
      g.beginPath();
      g.arc(x + ts * 0.32, y + ts * 0.3, ts * 0.12, 0, Math.PI * 2);
      g.arc(x + ts * 0.62, y + ts * 0.42, ts * 0.08, 0, Math.PI * 2);
      g.fill();
    }
    for (const gi of goals) {
      const [x, y] = pos(gi);
      g.fillStyle = '#0e7490';
      g.beginPath();
      g.arc(x + ts / 2, y + ts / 2, ts * 0.42, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#22c55e';
      g.beginPath();
      g.moveTo(x + ts / 2, y + ts / 2);
      g.arc(x + ts / 2, y + ts / 2, ts * 0.3, 0.4, Math.PI * 2 - 0.1);
      g.closePath();
      g.fill();
      g.strokeStyle = '#15803d';
      g.lineWidth = 1;
      g.stroke();
    }
    const e = anim >= 1 ? 1 : 1 - (1 - anim) * (1 - anim);
    p.boxes.forEach((b, i) => {
      const fb = from.boxes[i] ?? b;
      const [x0, y0] = pos(fb);
      const [x1, y1] = pos(b);
      crate(g, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, ts, anim >= 1 && goals.includes(b));
    });
    const [px0, py0] = pos(from.player);
    const [px1, py1] = pos(p.player);
    frog(g, px0 + (px1 - px0) * e, py0 + (py1 - py0) * e, ts, rm() ? 0 : Math.sin(Math.min(1, anim) * Math.PI));
  };

  const layout = () => {
    btns = [];
    if (screen === 'map') {
      btns.push({ x: 14, y: 572, w: 60, h: 52, label: '◀', off: chapter === 0, on: () => (chapter = Math.max(0, chapter - 1)) });
      btns.push({ x: W - 74, y: 572, w: 60, h: 52, label: '▶', off: chapter >= LEVELS / CHAPTER - 1 || !unlocked(pr, (chapter + 1) * CHAPTER), on: () => chapter++ });
      const c = pr.current;
      btns.push({ x: 90, y: 572, w: W - 180, h: 52, label: S.level(c + 1), main: true, on: () => open(c) });
    } else if (p && winT >= 0) {
      const last = p.lv >= LEVELS - 1;
      btns.push({
        x: 60,
        y: 400,
        w: W - 120,
        h: 54,
        label: chapterDone || last ? S.finishChapter : S.next,
        main: true,
        on: () => (chapterDone || last ? finishChapter() : open(p!.lv + 1)),
      });
      btns.push({ x: 60, y: 464, w: W - 120, h: 44, label: S.replay, on: () => open(p!.lv) });
    } else if (p) {
      const bw = (W - 40) / 3;
      btns.push({ x: 10, y: 572, w: bw, h: 52, label: S.undo, off: !p.history.length, on: () => tryUndo() });
      btns.push({ x: 20 + bw, y: 572, w: bw, h: 52, label: S.restart, off: !p.moves, on: () => (restart(p!), (queue = []), (anim = 1), (from = { player: p!.player, boxes: p!.boxes.slice() }), saveAll()) });
      btns.push({ x: 30 + bw * 2, y: 572, w: bw, h: 52, label: S.map, on: () => ((screen = 'map'), (chapter = Math.floor(p!.lv / CHAPTER)), saveAll()) });
    }
    focus = Math.min(focus, btns.length - 1);
  };

  const tryUndo = () => {
    if (!p) return;
    queue = [];
    if (undo(p)) {
      from = { player: p.player, boxes: p.boxes.slice() };
      anim = 1;
      beep(snd(), 300, 40, 'sine', 0.03);
      saveAll();
    }
  };

  const drawBtn = (g: CanvasRenderingContext2D, b: Btn, i: number) => {
    g.fillStyle = b.main ? (b.off ? '#3f6212' : '#65a30d') : b.off ? 'rgba(20,83,45,0.5)' : 'rgba(20,83,45,0.9)';
    roundRectPath(g, b.x, b.y, b.w, b.h, 14);
    g.fill();
    g.strokeStyle = kb && i === focus ? '#fff' : 'rgba(187,247,208,0.35)';
    g.lineWidth = kb && i === focus ? 3 : 1.5;
    g.stroke();
    text(g, b.label, b.x + b.w / 2, b.y + b.h / 2, '800 15px system-ui, sans-serif', b.off ? 'rgba(220,252,231,0.35)' : '#f0fdf4', 'center', b.w - 8);
  };

  // Lily-pad positions along a winding path for the ten levels of a chapter.
  const padPos = (k: number) => [W / 2 + Math.sin(k * 1.1) * 110, 500 - k * 42] as const;
  const mapLevelAt = (x: number, y: number) => {
    for (let k = 0; k < CHAPTER; k++) {
      const [px, py] = padPos(k);
      if (Math.hypot(x - px, y - py) < 24) return chapter * CHAPTER + k;
    }
    return -1;
  };

  const drawMap = (g: CanvasRenderingContext2D) => {
    text(g, S.chapter(chapter + 1, S.chapters[chapter]!), W / 2, 34, '900 18px system-ui, sans-serif', '#f0fdf4', 'center', W - 20);
    text(g, S.stars(totalStars(pr), LEVELS * 3), W / 2, 58, '700 13px system-ui, sans-serif', '#fde047', 'center');
    g.strokeStyle = 'rgba(187,247,208,0.25)';
    g.setLineDash([4, 8]);
    g.lineWidth = 3;
    g.beginPath();
    for (let k = 0; k < CHAPTER; k++) g.lineTo(...padPos(k));
    g.stroke();
    g.setLineDash([]);
    for (let k = 0; k < CHAPTER; k++) {
      const lv = chapter * CHAPTER + k;
      const [x, y] = padPos(k);
      const open = unlocked(pr, lv);
      const st = pr.stars[lv]!;
      const cur = lv === pr.current;
      if (cur) {
        g.fillStyle = `rgba(253,224,71,${0.25 + 0.15 * Math.sin(time * 4)})`;
        g.beginPath();
        g.arc(x, y, 28, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = open ? (st ? '#22c55e' : '#4ade80') : '#3f6212';
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, 21, 0.5, Math.PI * 2 - 0.1);
      g.closePath();
      g.fill();
      text(g, String(lv + 1), x, y - 2, '900 14px system-ui, sans-serif', open ? '#052e16' : '#1a2e05', 'center');
      if (st) text(g, '★'.repeat(st) + '☆'.repeat(3 - st), x, y + 30, '700 11px system-ui, sans-serif', '#fde047', 'center');
    }
    btns.forEach((b, i) => drawBtn(g, b, i));
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    layout();
    pond(g);
    if (screen === 'map' || !p) {
      drawMap(g);
    } else {
      text(g, S.level(p.lv + 1), 14, 22, '900 17px system-ui, sans-serif', '#f0fdf4');
      text(g, S.chapters[Math.floor(p.lv / CHAPTER)]!, 14, 46, '600 11px system-ui, sans-serif', '#86efac');
      text(g, S.moves(p.moves), W - 14, 22, '700 13px system-ui, sans-serif', '#dcfce7', 'right');
      text(g, S.pushes(p.pushes, p.level.par), W - 14, 46, '700 12px system-ui, sans-serif', p.pushes <= p.level.par ? '#fde047' : '#fca5a5', 'right');
      drawBoard(g);
      if (p.lv === 0 && p.moves === 0) text(g, S.hint, W / 2, 556, '700 11.5px system-ui, sans-serif', '#dcfce7', 'center', W - 20);
      if (winT < 0) btns.forEach((b, i) => drawBtn(g, b, i));
    }
    for (const s of sparkles) {
      g.globalAlpha = Math.max(0, 1 - s.life);
      g.fillStyle = s.col;
      g.beginPath();
      g.arc(s.x, s.y, 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    if (p && winT >= 0 && screen === 'play') {
      const a = Math.min(1, winT * 3);
      g.globalAlpha = a;
      g.fillStyle = 'rgba(5,46,22,0.75)';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#f0fdf4';
      roundRectPath(g, 40, 200, W - 80, 330, 20);
      g.fill();
      text(g, S.solved, W / 2, 246, '900 26px system-ui, sans-serif', '#166534', 'center');
      for (let k = 0; k < 3; k++) {
        const on = k < newStars;
        const pop = Math.min(1, Math.max(0, (winT - 0.2 - k * 0.2) * 5));
        g.font = `900 ${36 + (on ? (1 - pop) * 20 : 0)}px system-ui, sans-serif`;
        g.fillStyle = on && pop > 0 ? '#eab308' : '#d1d5db';
        g.textAlign = 'center';
        g.fillText('★', W / 2 + (k - 1) * 52, 300);
      }
      text(g, S.pushes(p.pushes, p.level.par), W / 2, 350, '700 14px system-ui, sans-serif', '#166534', 'center');
      g.globalAlpha = 1;
      btns.forEach((b, i) => drawBtn(g, b, i));
    }
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.fillStyle = 'rgba(5,46,22,0.9)';
      roundRectPath(g, 30, 520, W - 60, 36, 12);
      g.fill();
      text(g, toast.text, W / 2, 538, '700 12.5px system-ui, sans-serif', '#dcfce7', 'center', W - 76);
      g.globalAlpha = 1;
    }
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    anim = Math.min(1, anim + dt / 0.11);
    if (winT >= 0) winT += dt;
    for (const s of sparkles) {
      s.life += dt * 1.4;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt;
    }
    sparkles = sparkles.filter((s) => s.life < 1);
    if (queue.length && anim >= 1) {
      stepT -= dt;
      if (stepT <= 0) {
        doMove(queue.shift()!);
        stepT = 0;
      }
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = readJSON<Progress | null>(PROGRESS, null);
    pr = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS ? saved : newProgress();
    p = null;
    screen = 'map';
    const resume = restored ? null : readJSON<{ lv: number; boxes: number[]; player: number; moves: number; pushes: number } | null>(PLAY, null);
    restored = true;
    if (resume && resume.lv >= 0 && resume.lv < LEVELS && unlocked(pr, resume.lv)) {
      open(resume.lv);
      if (p && resume.boxes.length === (p as Play).boxes.length) {
        const q = p as Play;
        q.boxes = resume.boxes;
        q.player = resume.player;
        q.moves = resume.moves;
        q.pushes = resume.pushes;
        from = { player: q.player, boxes: q.boxes.slice() };
      }
    }
    chapter = Math.floor(pr.current / CHAPTER);
    winT = -1;
    ended = false;
    chapterDone = false;
    queue = [];
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __lily: () => ({ p, pr }) });

  const press = (i: number) => {
    const b = btns[i];
    if (!b || b.off) return;
    b.on();
    beep(snd(), 600, 30, 'triangle', 0.025);
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      queue = [];
      saveAll();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      layout();
      const playing = screen === 'play' && p && winT < 0;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') down = { x: a.x, y: a.y };
        if (a.phase !== 'up' || !down) return;
        const moved = Math.hypot(a.x - down.x, a.y - down.y);
        down = null;
        if (moved > 14) return; // a swipe; handled as a direction
        const hit = btns.findIndex((b) => a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h);
        if (hit >= 0) return press(hit);
        if (screen === 'map') {
          const lv = mapLevelAt(a.x, a.y);
          if (lv >= 0) {
            if (unlocked(pr, lv)) open(lv);
            else say(S.locked);
          }
          return;
        }
        if (!playing || !p) return;
        const { ts, ox, oy } = geom();
        const c = Math.floor((a.x - ox) / ts);
        const r = Math.floor((a.y - oy) / ts);
        if (c < 0 || r < 0 || c >= p.level.w || r >= p.level.h) return;
        const target = r * p.level.w + c;
        // Tap next to the frog: step (and push) that way. Further away: walk there.
        const pc = p.player % p.level.w;
        const prw = Math.floor(p.player / p.level.w);
        if (Math.abs(c - pc) + Math.abs(r - prw) === 1) queue = [c > pc ? 1 : c < pc ? 3 : r > prw ? 2 : 0];
        else queue = path(p, target) ?? [];
        stepT = 0;
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        if (playing) {
          queue = [];
          if (anim < 1) anim = 1;
          doMove(DIR_INDEX[a.dir]);
        } else {
          kb = true;
          const d = a.dir === 'up' || a.dir === 'left' ? -1 : 1;
          if (screen === 'map' && (a.dir === 'left' || a.dir === 'right')) {
            const lv = Math.max(0, Math.min(LEVELS - 1, pr.current + d));
            if (unlocked(pr, lv)) pr.current = lv;
            chapter = Math.floor(pr.current / CHAPTER);
          } else focus = (focus + d + btns.length) % btns.length;
        }
      } else if (a.type === 'primary') {
        if (screen === 'map') open(pr.current);
        else if (winT >= 0) press(focus);
      } else if (a.type === 'digit' && a.value === 0) tryUndo();
      else if (a.type === 'key' && playing && p) {
        if (a.key === 'q') tryUndo();
        else {
          restart(p);
          from = { player: p.player, boxes: p.boxes.slice() };
          saveAll();
        }
      }
    },
    dispose: () => {
      loop.stop();
      saveAll();
    },
  };
}
