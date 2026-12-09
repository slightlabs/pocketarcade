import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  cone,
  createRun,
  DX,
  DY,
  generate,
  GH,
  guardAt,
  guardDir,
  GW,
  LEVELS,
  move,
  newProgress,
  restart,
  score,
  SITES,
  starsFor,
  totalStars,
  undo,
  unlocked,
  type Progress,
  type Run,
} from './logic';

export const W = 360;
export const H = 640;
const TS = 32;
const OX = (W - GW * TS) / 2;
const OY = 54;
const BY = OY + GH * TS + 6;
const THEME = [
  { floor: ['#d6c7a1', '#c9b88d'], wall: '#1c1917', top: '#3f3a36', glow: '#fde68a' },
  { floor: ['#a1622a', '#8f5524'], wall: '#0c0a09', top: '#3b1f1a', glow: '#fca5a5' },
  { floor: ['#7d8ea6', '#6b7c94'], wall: '#020617', top: '#1e293b', glow: '#93c5fd' },
];
type Phase = 'menu' | 'play';

export default function createNightglass(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `nightglass:progress:${diff()}`;
  let prog: Progress = newProgress();
  let phase: Phase = 'menu';
  let r: Run | null = null;
  let anim = 1; // 0..1 tween between the previous and current turn
  let prevPos = 0;
  let time = 0;
  let resultT = 0;
  let swipe: { x: number; y: number } | null = null;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let sparkles: { x: number; y: number; life: number }[] = [];
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const site = (i: number) => (i >= SITES[2]! ? 2 : i >= SITES[1]! ? 1 : 0);
  const status = () => {
    ctx.onScore(score(prog));
    const st = S.status((r?.index ?? 0) + 1, totalStars(prog));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const tile = (i: number): [number, number] => [OX + (i % GW) * TS + TS / 2, OY + Math.floor(i / GW) * TS + TS / 2];

  const open = (i: number) => {
    r = createRun(generate(i, diff()), i);
    phase = 'play';
    anim = 1;
    prevPos = r.pos;
    focus = 0;
    beep(snd(), 440, 80, 'sine', 0.03);
  };

  const doMove = (mv: number) => {
    if (!r || r.phase !== 'play') return;
    const before = r.pos;
    const gotBefore = r.got.filter(Boolean).length;
    const res = move(r, mv);
    if (res === 'wall') {
      beep(snd(), 120, 40, 'square', 0.02);
      return;
    }
    prevPos = before;
    anim = rm() ? 1 : 0;
    if (r.got.filter(Boolean).length > gotBefore) {
      const [x, y] = tile(r.pos);
      for (let k = 0; k < 10; k++) sparkles.push({ x: x + (Math.random() - 0.5) * 24, y: y + (Math.random() - 0.5) * 24, life: Math.random() * 0.3 });
      beep(snd(), 1318, 90, 'triangle', 0.05);
      beep(snd(), 1760, 140, 'triangle', 0.04);
    } else beep(snd(), mv === 4 ? 300 : 520 + (r.turns % 2) * 40, 25, 'sine', 0.015);
    if (res === 'caught') {
      beep(snd(), 880, 120, 'square', 0.05);
      beep(snd(), 660, 200, 'square', 0.05);
      haptic(ctx.settings.vibration, [40, 30, 40]);
      resultT = 0;
    } else if (res === 'escaped') {
      const st = starsFor(r.level.par, r.turns);
      prog.stars[r.index] = Math.max(prog.stars[r.index]!, st);
      prog.best[r.index] = prog.best[r.index] ? Math.min(prog.best[r.index]!, r.turns) : r.turns;
      writeJSON(key(), prog);
      for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 3), 160, 'triangle', 0.05);
      resultT = 0;
    }
  };

  // ---- drawing ------------------------------------------------------------

  const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    c.font = font;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(t, x, y, max);
  };
  const button = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; font?: string } = {}) => {
    c.globalAlpha = opts.off ? 0.4 : 1;
    c.fillStyle = col;
    roundRectPath(c, x, y, w, h, 10);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.1)';
    roundRectPath(c, x, y, w, h / 2, 10);
    c.fill();
    if (kb && hits.length === focus && !(phase === 'play' && r?.phase !== 'escaped')) {
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      roundRectPath(c, x, y, w, h, 10);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const ease = (k: number) => 1 - (1 - k) * (1 - k);

  const drawLevel = (c: CanvasRenderingContext2D, run: Run) => {
    const lv = run.level;
    const th = THEME[site(run.index)]!;
    c.fillStyle = '#020617';
    c.fillRect(0, 0, W, H);
    // Floor and walls.
    for (let i = 0; i < GW * GH; i++) {
      const x = OX + (i % GW) * TS;
      const y = OY + Math.floor(i / GW) * TS;
      if (lv.walls[i]) continue;
      c.fillStyle = th.floor[((i % GW) + Math.floor(i / GW)) % 2]!;
      c.fillRect(x, y, TS, TS);
      if (site(run.index) === 1) {
        c.fillStyle = 'rgba(0,0,0,0.12)';
        c.fillRect(x, y + TS / 2, TS, 1);
      } else if (site(run.index) === 2) {
        c.fillStyle = 'rgba(255,255,255,0.15)';
        for (const [dx, dy] of [
          [4, 4],
          [TS - 5, 4],
          [4, TS - 5],
          [TS - 5, TS - 5],
        ])
          c.fillRect(x + dx!, y + dy!, 1.5, 1.5);
      }
    }
    // Darkness over the floor, lifted by the guards' torches.
    c.fillStyle = 'rgba(2,6,23,0.42)';
    c.fillRect(OX, OY, GW * TS, GH * TS);
    for (let i = 0; i < GW * GH; i++) {
      if (!lv.walls[i]) continue;
      const x = OX + (i % GW) * TS;
      const y = OY + Math.floor(i / GW) * TS;
      c.fillStyle = th.wall;
      c.fillRect(x, y, TS, TS);
      c.fillStyle = th.top;
      c.fillRect(x, y, TS, TS - 8);
      c.fillStyle = 'rgba(255,255,255,0.06)';
      c.fillRect(x + 2, y + 2, TS - 4, 3);
    }
    const k = ease(anim);
    const t = run.t;
    // Next turn's cones as faint outlines, current cones as light.
    lv.guards.forEach((g) => {
      for (const tt of [t + 1, t]) {
        const at = guardAt(g, tt);
        const seen = cone(lv.walls, at, guardDir(g, tt), g.range);
        for (const s of [at, ...seen]) {
          const [x, y] = tile(s);
          if (tt === t) {
            c.fillStyle = g.camera ? 'rgba(248,113,113,0.38)' : 'rgba(253,230,138,0.42)';
            c.fillRect(x - TS / 2, y - TS / 2, TS, TS);
          } else {
            c.strokeStyle = g.camera ? 'rgba(248,113,113,0.45)' : 'rgba(253,230,138,0.4)';
            c.lineWidth = 1;
            c.setLineDash([3, 3]);
            c.strokeRect(x - TS / 2 + 3, y - TS / 2 + 3, TS - 6, TS - 6);
            c.setLineDash([]);
          }
        }
      }
      // Patrol route.
      if (!g.camera && g.path.length > 1) {
        c.strokeStyle = 'rgba(147,197,253,0.25)';
        c.lineWidth = 2;
        c.beginPath();
        g.path.forEach((p, i) => {
          const [x, y] = tile(p);
          if (i === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        });
        c.stroke();
      }
    });
    // Exit.
    const allGot = run.got.every(Boolean);
    const [ex, ey] = tile(lv.exit);
    c.fillStyle = '#1e293b';
    roundRectPath(c, ex - 12, ey - 13, 24, 26, 4);
    c.fill();
    c.fillStyle = allGot ? '#22c55e' : '#7f1d1d';
    c.fillRect(ex - 3, ey - 18, 6, 4);
    if (allGot && !rm()) {
      c.strokeStyle = `rgba(34,197,94,${0.5 + 0.4 * Math.sin(time * 5)})`;
      c.lineWidth = 2;
      roundRectPath(c, ex - 14, ey - 15, 28, 30, 5);
      c.stroke();
    }
    c.fillStyle = '#fde047';
    c.fillRect(ex + 6, ey, 2, 3);
    // Gems.
    lv.gems.forEach((gm, i) => {
      if (run.got[i]) return;
      const [x, y] = tile(gm);
      const bob = rm() ? 0 : Math.sin(time * 3 + i) * 1.5;
      const gr = c.createRadialGradient(x, y, 0, x, y, 16);
      gr.addColorStop(0, 'rgba(103,232,249,0.6)');
      gr.addColorStop(1, 'rgba(103,232,249,0)');
      c.fillStyle = gr;
      c.fillRect(x - 16, y - 16, 32, 32);
      c.fillStyle = '#22d3ee';
      c.beginPath();
      c.moveTo(x, y - 9 + bob);
      c.lineTo(x + 7, y - 2 + bob);
      c.lineTo(x, y + 8 + bob);
      c.lineTo(x - 7, y - 2 + bob);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.8)';
      c.beginPath();
      c.moveTo(x - 2, y - 6 + bob);
      c.lineTo(x + 2, y - 4 + bob);
      c.lineTo(x - 2, y + bob);
      c.fill();
    });
    // Guards and cameras, tweened.
    lv.guards.forEach((g) => {
      const a = guardAt(g, Math.max(0, t - 1));
      const b = guardAt(g, t);
      const [ax, ay] = tile(t > 0 ? a : b);
      const [bx, by] = tile(b);
      const x = lerp(ax, bx, k);
      const y = lerp(ay, by, k);
      const d = guardDir(g, t);
      if (g.camera) {
        c.fillStyle = '#334155';
        roundRectPath(c, x - 8, y - 6, 16, 12, 3);
        c.fill();
        c.fillStyle = '#0f172a';
        c.beginPath();
        c.arc(x + DX[d]! * 7, y + DY[d]! * 7, 4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = Math.sin(time * 6) > 0 || rm() ? '#ef4444' : '#7f1d1d';
        c.beginPath();
        c.arc(x - 4, y - 3, 1.8, 0, Math.PI * 2);
        c.fill();
        return;
      }
      c.fillStyle = 'rgba(0,0,0,0.35)';
      c.beginPath();
      c.ellipse(x, y + 9, 9, 3.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1e3a8a';
      c.beginPath();
      c.arc(x, y + 1, 9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fcd9b6';
      c.beginPath();
      c.arc(x, y - 3, 5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f172a';
      c.fillRect(x - 6, y - 9, 12, 4);
      // Torch.
      c.fillStyle = '#fde047';
      c.beginPath();
      c.arc(x + DX[d]! * 10, y + DY[d]! * 10, 2.5, 0, Math.PI * 2);
      c.fill();
    });
    // Thief.
    const [px0, py0] = tile(prevPos);
    const [px1, py1] = tile(run.pos);
    const px = lerp(px0, px1, k);
    const py = lerp(py0, py1, k) - (rm() ? 0 : Math.sin(k * Math.PI) * 3);
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.beginPath();
    c.ellipse(px, py + 10, 8, 3, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#111827';
    c.beginPath();
    c.arc(px, py + 1, 8.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#374151';
    c.beginPath();
    c.arc(px, py - 4, 5.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f8fafc';
    c.fillRect(px - 4, py - 5, 8, 2.5);
    c.fillStyle = '#111827';
    c.fillRect(px - 2.5, py - 4.5, 1.5, 1.5);
    c.fillRect(px + 1, py - 4.5, 1.5, 1.5);
    // Loot bag grows with gems.
    const n = run.got.filter(Boolean).length;
    if (n) {
      c.fillStyle = '#a16207';
      c.beginPath();
      c.arc(px + 7, py + 4, 3 + n, 0, Math.PI * 2);
      c.fill();
    }
    for (const s of sparkles) {
      c.globalAlpha = Math.max(0, 1 - s.life);
      c.fillStyle = '#a5f3fc';
      c.fillRect(s.x - 1.5, s.y - 1.5 - s.life * 10, 3, 3);
    }
    c.globalAlpha = 1;
    if (run.phase === 'caught') {
      const g = lv.guards[run.caughtBy];
      if (g) {
        const [gx, gy] = tile(guardAt(g, t));
        text(c, '❗', gx, gy - 18, '900 18px system-ui, sans-serif', '#ef4444', 'center');
      }
      c.strokeStyle = `rgba(239,68,68,${0.6 + 0.3 * Math.sin(time * 10)})`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(px, py, 14, 0, Math.PI * 2);
      c.stroke();
    }
    // HUD.
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, W, OY - 4);
    text(c, `${S.level(run.index + 1)} · ${S.sites[site(run.index)]}`, 10, 16, '900 13px Georgia, serif', th.glow, 'left', 220);
    text(c, S.turns(run.turns, lv.par), 10, 36, '700 11px system-ui, sans-serif', '#94a3b8');
    text(c, S.gems(n, lv.gems.length), W - 10, 16, '900 14px system-ui, sans-serif', '#67e8f9', 'right');
    const best = prog.stars[run.index]!;
    text(c, '★'.repeat(best) + '☆'.repeat(3 - best), W - 10, 36, '900 12px system-ui, sans-serif', '#fde047', 'right');
    if (run.index === 0 && run.turns === 0) {
      c.fillStyle = 'rgba(15,23,42,0.88)';
      roundRectPath(c, 14, OY + 6, W - 28, 32, 10);
      c.fill();
      text(c, S.hint, W / 2, OY + 22, '700 10px system-ui, sans-serif', '#f8fafc', 'center', W - 36);
    }
    // Controls.
    const ok = run.phase === 'play';
    button(c, 8, BY, 76, 44, S.undo, '#334155', () => {
      if (r && undo(r)) {
        prevPos = r.pos;
        anim = 1;
        beep(snd(), 330, 40, 'sine', 0.02);
      }
    }, { off: !run.history.length, font: '800 11px system-ui, sans-serif' });
    button(c, 8, BY + 50, 76, 44, S.restart, '#334155', () => {
      if (r) {
        restart(r);
        prevPos = r.pos;
        anim = 1;
      }
    }, { font: '800 11px system-ui, sans-serif' });
    button(c, 152, BY, 56, 44, '▲', '#1e3a8a', () => doMove(0), { off: !ok, font: '900 16px system-ui, sans-serif' });
    button(c, 92, BY + 50, 56, 44, '◀', '#1e3a8a', () => doMove(3), { off: !ok, font: '900 16px system-ui, sans-serif' });
    button(c, 152, BY + 50, 56, 44, '▼', '#1e3a8a', () => doMove(2), { off: !ok, font: '900 16px system-ui, sans-serif' });
    button(c, 212, BY + 50, 56, 44, '▶', '#1e3a8a', () => doMove(1), { off: !ok, font: '900 16px system-ui, sans-serif' });
    button(c, 276, BY, 76, 44, S.wait, '#4c1d95', () => doMove(4), { off: !ok, font: '800 11px system-ui, sans-serif' });
    button(c, 276, BY + 50, 76, 44, S.menu, '#1e293b', () => {
      phase = 'menu';
      r = null;
      focus = 0;
    }, { font: '900 16px system-ui, sans-serif' });
    // Result overlays.
    if (run.phase === 'caught' && resultT > 0.5) {
      c.fillStyle = 'rgba(127,29,29,0.55)';
      roundRectPath(c, 30, OY + 150, W - 60, 90, 14);
      c.fill();
      text(c, S.caught, W / 2, OY + 180, '900 26px Georgia, serif', '#fecaca', 'center');
      text(c, S.caughtSub, W / 2, OY + 214, '700 11px system-ui, sans-serif', '#fff', 'center', W - 70);
    }
    if (run.phase === 'escaped' && resultT > 0.4) {
      c.fillStyle = 'rgba(2,6,23,0.8)';
      c.fillRect(0, 0, W, H);
      text(c, S.escaped, W / 2, 200, '900 30px Georgia, serif', '#86efac', 'center');
      const st = starsFor(lv.par, run.turns);
      for (let k2 = 0; k2 < 3; k2++) {
        const pop = rm() ? 1 : Math.min(1, Math.max(0, (resultT - 0.6 - k2 * 0.25) * 4));
        c.globalAlpha = k2 < st ? pop : 0.3;
        text(c, '★', W / 2 + (k2 - 1) * 46, 252, '900 40px system-ui, sans-serif', k2 < st ? '#fde047' : '#475569', 'center');
      }
      c.globalAlpha = 1;
      text(c, S.turns(run.turns, lv.par), W / 2, 292, '800 14px system-ui, sans-serif', '#e2e8f0', 'center');
      hits = [];
      if (run.index < LEVELS - 1) button(c, 60, 330, W - 120, 50, S.next, '#2563eb', () => open(run.index + 1));
      else
        button(c, 60, 330, W - 120, 50, S.finish, '#16a34a', () => {
          phase = 'menu';
          r = null;
        });
      button(c, 60, 390, W - 120, 44, S.again, '#334155', () => {
        if (r) {
          restart(r);
          prevPos = r.pos;
          anim = 1;
        }
      });
      button(c, 60, 444, W - 120, 40, `${S.menu} ${S.heists}`, '#1e293b', () => {
        phase = 'menu';
        r = null;
        focus = 0;
      });
    }
  };

  const renderMenu = (c: CanvasRenderingContext2D) => {
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1120');
    bg.addColorStop(1, '#020617');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    // Searchlights sweeping the backdrop.
    if (!rm())
      for (let k = 0; k < 2; k++) {
        const a = Math.sin(time * 0.6 + k * 2) * 0.6 - Math.PI / 2;
        const gx = k ? W - 40 : 40;
        c.fillStyle = 'rgba(253,230,138,0.05)';
        c.beginPath();
        c.moveTo(gx, H);
        c.lineTo(gx + Math.cos(a - 0.12) * 800, H + Math.sin(a - 0.12) * 800);
        c.lineTo(gx + Math.cos(a + 0.12) * 800, H + Math.sin(a + 0.12) * 800);
        c.fill();
      }
    text(c, 'Nightglass', W / 2, 34, '900 30px Georgia, serif', '#e0e7ff', 'center');
    text(c, S.stars(totalStars(prog), LEVELS * 3), W / 2, 62, '800 14px system-ui, sans-serif', '#fde047', 'center');
    let y = 84;
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const from = SITES[sIdx]!;
      const to = SITES[sIdx + 1] ?? LEVELS;
      text(c, S.sites[sIdx]!, 16, y + 10, '800 13px Georgia, serif', THEME[sIdx]!.glow);
      y += 22;
      for (let i = from; i < to; i++) {
        const k = i - from;
        const x = 14 + (k % 4) * 84;
        const yy = y + Math.floor(k / 4) * 60;
        const isOpen = unlocked(prog, i);
        const hl = kb && hits.length === focus;
        c.fillStyle = isOpen ? (prog.stars[i] ? 'rgba(34,197,94,0.2)' : 'rgba(99,102,241,0.25)') : 'rgba(15,23,42,0.7)';
        roundRectPath(c, x, yy, 78, 54, 10);
        c.fill();
        c.strokeStyle = hl ? '#fff' : isOpen ? 'rgba(165,180,252,0.5)' : 'rgba(71,85,105,0.4)';
        c.lineWidth = hl ? 3 : 1.5;
        c.stroke();
        text(c, isOpen ? `${i + 1}` : '🔒', x + 39, yy + 19, '900 16px system-ui, sans-serif', isOpen ? '#fff' : '#64748b', 'center');
        if (isOpen) text(c, '★'.repeat(prog.stars[i]!) + '☆'.repeat(3 - prog.stars[i]!), x + 39, yy + 40, '900 12px system-ui, sans-serif', '#fde047', 'center');
        hits.push({ x, y: yy, w: 78, h: 54, off: !isOpen, on: () => open(i) });
      }
      y += Math.ceil((to - from) / 4) * 60 + 6;
    }
    if (prog.stars.every((st) => st > 0)) button(c, 90, H - 52, W - 180, 42, S.finish, '#16a34a', finish);
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    if (phase === 'play' && r) drawLevel(c, r);
    else renderMenu(c);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), prog);
    ctx.onShareText?.(S.share(totalStars(prog), prog.stars.filter((x) => x > 0).length));
    loop.stop();
    render();
    ctx.onGameOver(score(prog));
  };

  const update = (dt: number) => {
    time += dt;
    anim = Math.min(1, anim + dt * 7);
    resultT += dt;
    for (const s of sparkles) s.life += dt * 1.5;
    sparkles = sparkles.filter((s) => s.life < 1);
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    if (!restored.has(k)) {
      const saved = readJSON<Progress | null>(k, null);
      prog = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS ? saved : newProgress();
    }
    restored.add(k);
    phase = 'menu';
    r = null;
    ended = false;
    lastStatus = '';
    focus = Math.max(0, prog.stars.findIndex((st) => !st));
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __night: () => ({ r, prog }) });

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
          if (phase === 'play' && a.y >= OY && a.y < OY + GH * TS) swipe = { x: a.x, y: a.y };
        } else if (a.phase === 'up' && swipe && r) {
          const dx = a.x - swipe.x;
          const dy = a.y - swipe.y;
          swipe = null;
          if (Math.hypot(dx, dy) > 18) doMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
          else {
            // A tap: step toward the tapped tile, or wait when tapping yourself.
            const [px, py] = tile(r.pos);
            const tx = a.x - px;
            const ty = a.y - py;
            if (Math.abs(tx) < TS / 2 && Math.abs(ty) < TS / 2) doMove(4);
            else doMove(Math.abs(tx) > Math.abs(ty) ? (tx > 0 ? 1 : 3) : ty > 0 ? 2 : 0);
          }
        }
        return;
      }
      kb = true;
      if (phase === 'play' && r && r.phase !== 'escaped') {
        if (a.type === 'direction' && a.pressed) doMove({ up: 0, right: 1, down: 2, left: 3 }[a.dir]);
        else if (a.type === 'primary') doMove(4);
        else if (a.type === 'key') {
          if (a.key === 'q') {
            if (undo(r)) {
              prevPos = r.pos;
              anim = 1;
            }
          } else {
            restart(r);
            prevPos = r.pos;
            anim = 1;
          }
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        const st = phase === 'menu' ? (a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : a.dir === 'up' ? -4 : 4) : a.dir === 'up' || a.dir === 'left' ? -1 : 1;
        focus = (((focus + st) % n) + n) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(focus, hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => loop.stop(),
  };
}
