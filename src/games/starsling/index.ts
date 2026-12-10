import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  advance,
  bodyPos,
  boost,
  boostsFor,
  DT,
  FH,
  generate,
  LEVELS,
  MAX_PULL,
  newProgress,
  newShot,
  PAD,
  preview,
  previewSecs,
  score,
  sector,
  SECTOR,
  starsFor,
  totalStars,
  unlocked,
  type Level,
  type Progress,
  type Shot,
} from './logic';

export const W = 360;
export const H = 640;
const OY = 40;
const SKY = [
  ['#020617', '#172554', '#3b82f6'],
  ['#0c0a1d', '#2e1065', '#a855f7'],
  ['#0a0a0a', '#3f0d12', '#f43f5e'],
  ['#021a1a', '#134e4a', '#2dd4bf'],
];

export default function createStarsling(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `starsling:progress:${diff()}`;
  let prog: Progress = newProgress();
  let phase: 'menu' | 'play' = 'menu';
  let idx = 0;
  let lv: Level | null = null;
  let angle = -Math.PI / 2;
  let power = 0.6;
  let shot: Shot | null = null;
  let tries = 0;
  let best = 0; // crystals on the best arrival this visit
  let showHint = false;
  let drag: { x: number; y: number } | null = null;
  let resultT = 0;
  let acc = 0;
  let time = 0;
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  const stars = Array.from({ length: 90 }, (_, i) => ({ x: (i * 137.5) % W, y: (i * 89.3) % H, r: (i % 3) * 0.5 + 0.6, tw: i * 1.7 }));
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const status = () => {
    ctx.onScore(score(prog));
    const st = S.status(idx + 1, totalStars(prog));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const burst = (x: number, y: number, n: number, col: string, sp = 160) => {
    if (rm()) return;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const v = Math.random() * sp;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, col });
    }
  };

  const open = (i: number) => {
    idx = i;
    lv = generate(i, diff());
    phase = 'play';
    angle = -Math.PI / 2;
    power = 0.6;
    shot = null;
    tries = 0;
    best = 0;
    showHint = false;
    focus = 0;
  };
  const launch = () => {
    if (!lv || (shot && shot.state === 'fly') || power < 0.12) return;
    shot = newShot(lv, angle, power, boostsFor(diff()));
    tries++;
    acc = 0;
    resultT = 0;
    beep(snd(), 220, 200, 'sawtooth', 0.04);
    beep(snd(), 440, 120, 'triangle', 0.03);
  };
  const onEnd = () => {
    if (!shot || !lv) return;
    resultT = 0;
    if (shot.state === 'home') {
      const got = shot.got.filter(Boolean).length;
      best = Math.max(best, got);
      const st = starsFor(got, lv.crystals.length);
      prog.stars[idx] = Math.max(prog.stars[idx]!, st);
      writeJSON(key(), prog);
      for (let k = 0; k < 5; k++) beep(snd(), 523 * 2 ** (k / 4), 180, 'triangle', 0.05);
      burst(shot.x, shot.y + OY, 40, '#86efac', 220);
    } else if (shot.state === 'crash') {
      beep(snd(), 90, 400, 'sawtooth', 0.06);
      haptic(ctx.settings.vibration, 120);
      burst(shot.x, shot.y + OY, 30, '#fb923c', 200);
    } else beep(snd(), 300, 300, 'sine', 0.04);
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
    c.fillStyle = 'rgba(255,255,255,0.12)';
    roundRectPath(c, x, y, w, h / 2, 10);
    c.fill();
    if (kb && hits.length === focus) {
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      roundRectPath(c, x, y, w, h, 10);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  const backdrop = (c: CanvasRenderingContext2D, sec: number) => {
    const [a, b, glow] = SKY[sec]!;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a!);
    g.addColorStop(1, b!);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    for (const [nx, ny, nr] of [
      [80, 180, 160],
      [290, 420, 190],
    ]) {
      const n = c.createRadialGradient(nx!, ny!, 0, nx!, ny!, nr!);
      n.addColorStop(0, glow + '33');
      n.addColorStop(1, glow + '00');
      c.fillStyle = n;
      c.fillRect(0, 0, W, H);
    }
    for (const st of stars) {
      c.globalAlpha = rm() ? 0.7 : 0.45 + 0.4 * Math.sin(time * 1.5 + st.tw);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  };

  const drawBody = (c: CanvasRenderingContext2D, l: Level, i: number, t: number) => {
    const b = l.bodies[i]!;
    const [x0, y0] = bodyPos(l, i, t);
    const x = x0;
    const y = y0 + OY;
    if (b.kind === 'hole') {
      if (!rm())
        for (let k = 0; k < 3; k++) {
          c.strokeStyle = `hsla(${280 + k * 30},90%,65%,${0.5 - k * 0.12})`;
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(x, y, 22 + k * 7, 8 + k * 3, time * (0.8 + k * 0.3), 0, Math.PI * 1.4);
          c.stroke();
        }
      const g = c.createRadialGradient(x, y, 0, x, y, 30);
      g.addColorStop(0, '#000');
      g.addColorStop(0.35, '#000');
      g.addColorStop(1, 'rgba(168,85,247,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, 30, 0, Math.PI * 2);
      c.fill();
      return;
    }
    if (b.kind === 'rock') {
      c.fillStyle = '#57534e';
      c.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + b.phase;
        const rr = b.r * (0.8 + ((k * 37) % 5) * 0.08);
        if (k === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.beginPath();
      c.arc(x - b.r * 0.3, y - b.r * 0.3, b.r * 0.3, 0, Math.PI * 2);
      c.fill();
      return;
    }
    const hue = b.kind === 'moon' ? 220 : b.hue;
    const sat = b.kind === 'moon' ? 8 : 60;
    // Atmosphere glow and gravity well hint.
    if (b.kind === 'planet') {
      const at = c.createRadialGradient(x, y, b.r * 0.9, x, y, b.r * 1.6);
      at.addColorStop(0, `hsla(${hue},80%,70%,0.35)`);
      at.addColorStop(1, `hsla(${hue},80%,70%,0)`);
      c.fillStyle = at;
      c.beginPath();
      c.arc(x, y, b.r * 1.6, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = `hsla(${hue},70%,70%,0.08)`;
      c.lineWidth = 1;
      for (const k of [2.4, 3.4]) {
        c.beginPath();
        c.arc(x, y, b.r * k, 0, Math.PI * 2);
        c.stroke();
      }
    }
    if (b.ring) {
      c.strokeStyle = `hsla(${hue + 40},50%,75%,0.55)`;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(x, y, b.r * 1.7, b.r * 0.45, -0.35, Math.PI, Math.PI * 2);
      c.stroke();
    }
    const g = c.createRadialGradient(x - b.r * 0.4, y - b.r * 0.4, b.r * 0.1, x, y, b.r);
    g.addColorStop(0, `hsl(${hue},${sat}%,72%)`);
    g.addColorStop(1, `hsl(${hue},${sat}%,28%)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, b.r, 0, Math.PI * 2);
    c.fill();
    if (b.kind === 'planet') {
      c.save();
      c.clip();
      c.fillStyle = `hsla(${hue + 20},50%,85%,0.18)`;
      for (let k = -2; k <= 2; k++) c.fillRect(x - b.r, y + k * b.r * 0.35 - 2, b.r * 2, 3 + (k % 2) * 2);
      c.restore();
    }
    if (b.ring) {
      c.strokeStyle = `hsla(${hue + 40},50%,80%,0.75)`;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(x, y, b.r * 1.7, b.r * 0.45, -0.35, 0, Math.PI);
      c.stroke();
    }
    if (b.kind === 'moon') {
      const p = l.bodies[b.parent]!;
      c.strokeStyle = 'rgba(255,255,255,0.08)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(p.x, p.y + OY, b.orbit, 0, Math.PI * 2);
      c.stroke();
    }
  };

  const drawShip = (c: CanvasRenderingContext2D, x: number, y: number, a: number, flame: boolean) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    if (flame) {
      c.fillStyle = Math.random() < 0.5 || rm() ? '#fb923c' : '#fde047';
      c.beginPath();
      c.moveTo(-6, -3);
      c.lineTo(-14 - Math.random() * 6, 0);
      c.lineTo(-6, 3);
      c.fill();
    }
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.moveTo(9, 0);
    c.lineTo(-6, -6);
    c.lineTo(-3, 0);
    c.lineTo(-6, 6);
    c.closePath();
    c.fill();
    c.fillStyle = '#38bdf8';
    c.beginPath();
    c.arc(2, 0, 2.2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };

  const renderPlay = (c: CanvasRenderingContext2D, l: Level) => {
    const sec = sector(idx);
    backdrop(c, sec);
    const t = shot ? shot.t : 0;
    // Wormholes.
    for (const w of l.worms)
      for (const [x, y, hue] of [
        [w.ax, w.ay + OY, 190],
        [w.bx, w.by + OY, 300],
      ] as [number, number, number][]) {
        for (let k = 0; k < 4; k++) {
          c.strokeStyle = `hsla(${hue},90%,65%,${0.7 - k * 0.15})`;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(x, y, 6 + k * 4, time * (2 + k) * (hue > 200 ? -1 : 1), time * (2 + k) * (hue > 200 ? -1 : 1) + Math.PI * 1.3);
          c.stroke();
        }
      }
    l.bodies.forEach((_, i) => drawBody(c, l, i, t));
    // Beacon.
    const bx = l.beacon.x;
    const by = l.beacon.y + OY;
    for (let k = 0; k < 3; k++) {
      const ph = rm() ? k / 3 : (time * 0.6 + k / 3) % 1;
      c.strokeStyle = `rgba(134,239,172,${0.8 * (1 - ph)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(bx, by, l.beacon.r * (0.5 + ph), 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = '#22c55e';
    c.beginPath();
    c.arc(bx, by, 5, 0, Math.PI * 2);
    c.fill();
    // Crystals.
    l.crystals.forEach((cr, i) => {
      if (shot && shot.got[i]) return;
      const x = cr.x;
      const y = cr.y + OY + (rm() ? 0 : Math.sin(time * 3 + i) * 1.5);
      const g = c.createRadialGradient(x, y, 0, x, y, 14);
      g.addColorStop(0, 'rgba(250,204,21,0.55)');
      g.addColorStop(1, 'rgba(250,204,21,0)');
      c.fillStyle = g;
      c.fillRect(x - 14, y - 14, 28, 28);
      c.fillStyle = '#facc15';
      c.beginPath();
      c.moveTo(x, y - 7);
      c.lineTo(x + 5, y);
      c.lineTo(x, y + 7);
      c.lineTo(x - 5, y);
      c.closePath();
      c.fill();
    });
    // Launch pad.
    c.fillStyle = '#334155';
    roundRectPath(c, PAD.x - 22, PAD.y + OY + 8, 44, 8, 3);
    c.fill();
    c.fillStyle = '#38bdf8';
    c.fillRect(PAD.x - 18, PAD.y + OY + 8, 36, 2);
    // Aim preview and hint ghost.
    const flying = shot && shot.state === 'fly';
    if (!shot) {
      if (showHint) {
        c.strokeStyle = 'rgba(250,204,21,0.5)';
        c.setLineDash([4, 4]);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(PAD.x, PAD.y + OY);
        c.lineTo(PAD.x + Math.cos(l.angle) * l.power * 90, PAD.y + OY + Math.sin(l.angle) * l.power * 90);
        c.stroke();
        c.setLineDash([]);
      }
      const pts = preview(l, angle, power, previewSecs(diff()));
      pts.forEach((p, i) => {
        c.globalAlpha = 1 - i / pts.length;
        c.fillStyle = '#e0f2fe';
        c.beginPath();
        c.arc(p.x, p.y + OY, 2, 0, Math.PI * 2);
        c.fill();
      });
      c.globalAlpha = 1;
      // Power arc.
      c.strokeStyle = power > 0.85 ? '#f87171' : '#38bdf8';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(PAD.x, PAD.y + OY, 22, angle - power * 1.2, angle + power * 1.2);
      c.stroke();
      drawShip(c, PAD.x, PAD.y + OY, angle, false);
      if (drag) {
        c.strokeStyle = 'rgba(255,255,255,0.3)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(PAD.x, PAD.y + OY);
        c.lineTo(PAD.x - Math.cos(angle) * power * MAX_PULL, PAD.y + OY - Math.sin(angle) * power * MAX_PULL);
        c.stroke();
      }
    }
    // Trail and probe.
    if (shot) {
      c.strokeStyle = 'rgba(125,211,252,0.6)';
      c.lineWidth = 2;
      c.beginPath();
      shot.trail.forEach((p, i) => {
        if (i === 0) c.moveTo(p.x, p.y + OY);
        else c.lineTo(p.x, p.y + OY);
      });
      if (shot.state === 'fly') c.lineTo(shot.x, shot.y + OY);
      c.stroke();
      if (shot.state === 'fly') drawShip(c, shot.x, shot.y + OY, Math.atan2(shot.vy, shot.vx), true);
    }
    for (const p of parts) {
      c.globalAlpha = Math.max(0, 1 - p.life);
      c.fillStyle = p.col;
      c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    c.globalAlpha = 1;
    // HUD.
    c.fillStyle = 'rgba(2,6,23,0.7)';
    c.fillRect(0, 0, W, OY - 4);
    text(c, `${S.level(idx + 1)} · ${S.sectors[sec]}`, 10, 12, '900 12px Georgia, serif', SKY[sec]![2]!, 'left', 220);
    text(c, S.tries(Math.max(1, tries + (flying ? 0 : 1))), 10, 27, '700 10px system-ui, sans-serif', '#94a3b8');
    const got = shot ? shot.got.filter(Boolean).length : 0;
    let crys = '';
    for (let i = 0; i < l.crystals.length; i++) crys += i < got ? '◆' : '◇';
    text(c, crys, W - 10, 12, '900 13px system-ui, sans-serif', '#facc15', 'right');
    const st = prog.stars[idx]!;
    text(c, '★'.repeat(st) + '☆'.repeat(3 - st), W - 10, 27, '900 11px system-ui, sans-serif', '#fde047', 'right');
    const msg = flying ? (shot!.boosts > 0 ? S.boost(shot!.boosts) : '') : showHint ? S.hintOn : S.aim;
    if (msg) text(c, msg, W / 2, OY + 14, '700 10px system-ui, sans-serif', 'rgba(255,255,255,0.8)', 'center', W - 20);
    // Bottom bar.
    const by2 = OY + FH + 6;
    button(c, 10, by2, 104, 32, S.menu, '#1e293b', () => {
      phase = 'menu';
      lv = null;
      shot = null;
      focus = 0;
    });
    button(c, W - 114, by2, 104, 32, S.hint, '#713f12', () => {
      showHint = true;
    }, { off: tries < 5 || showHint || !!flying });
    // Outcome banners.
    if (shot && shot.state !== 'fly' && shot.state !== 'home' && resultT < 1.2) {
      c.globalAlpha = Math.min(1, 2.4 - resultT * 2);
      text(c, shot.state === 'crash' ? S.crash : S.lost, W / 2, 250, '900 26px Georgia, serif', '#fca5a5', 'center');
      c.globalAlpha = 1;
    }
    if (shot && shot.state === 'home' && resultT > 0.5) {
      hits = [];
      c.fillStyle = 'rgba(2,6,23,0.75)';
      c.fillRect(0, 0, W, H);
      text(c, S.home, W / 2, 200, '900 28px Georgia, serif', '#86efac', 'center');
      const sNow = starsFor(shot.got.filter(Boolean).length, l.crystals.length);
      for (let k = 0; k < 3; k++) {
        const pop = rm() ? 1 : Math.min(1, Math.max(0, (resultT - 0.7 - k * 0.25) * 4));
        c.globalAlpha = k < sNow ? pop : 0.3;
        text(c, '★', W / 2 + (k - 1) * 46, 252, '900 40px system-ui, sans-serif', k < sNow ? '#fde047' : '#475569', 'center');
      }
      c.globalAlpha = 1;
      text(c, crys, W / 2, 292, '900 16px system-ui, sans-serif', '#facc15', 'center');
      if (idx < LEVELS - 1) button(c, 60, 330, W - 120, 48, S.next, '#2563eb', () => open(idx + 1));
      button(c, 60, 388, W - 120, 42, S.again, '#334155', () => {
        shot = null;
      });
      button(c, 60, 440, W - 120, 40, S.menu, '#1e293b', () => {
        phase = 'menu';
        lv = null;
        shot = null;
        focus = 0;
      });
    }
  };

  const renderMenu = (c: CanvasRenderingContext2D) => {
    backdrop(c, 0);
    text(c, 'Starsling', W / 2, 32, '900 30px Georgia, serif', '#e0f2fe', 'center');
    text(c, S.stars(totalStars(prog), LEVELS * 3), W / 2, 60, '800 14px system-ui, sans-serif', '#fde047', 'center');
    let y = 80;
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      text(c, S.sectors[sIdx]!, 14, y + 9, '800 12px Georgia, serif', SKY[sIdx]![2]!);
      y += 20;
      for (let k = 0; k < SECTOR; k++) {
        const i = sIdx * SECTOR + k;
        const x = 12 + (k % 5) * 68;
        const yy = y + Math.floor(k / 5) * 50;
        const isOpen = unlocked(prog, i);
        const hl = kb && hits.length === focus;
        c.fillStyle = isOpen ? (prog.stars[i] ? 'rgba(34,197,94,0.2)' : 'rgba(59,130,246,0.25)') : 'rgba(15,23,42,0.7)';
        roundRectPath(c, x, yy, 62, 44, 9);
        c.fill();
        c.strokeStyle = hl ? '#fff' : isOpen ? 'rgba(147,197,253,0.45)' : 'rgba(71,85,105,0.4)';
        c.lineWidth = hl ? 3 : 1.2;
        c.stroke();
        text(c, isOpen ? `${i + 1}` : '🔒', x + 31, yy + 16, '900 14px system-ui, sans-serif', isOpen ? '#fff' : '#64748b', 'center');
        if (isOpen) text(c, '★'.repeat(prog.stars[i]!) + '☆'.repeat(3 - prog.stars[i]!), x + 31, yy + 33, '900 10px system-ui, sans-serif', '#fde047', 'center');
        hits.push({ x, y: yy, w: 62, h: 44, off: !isOpen, on: () => open(i) });
      }
      y += 106;
    }
    if (prog.stars.every((st) => st > 0)) button(c, 100, H - 46, W - 200, 38, S.finish, '#16a34a', finish);
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    if (phase === 'play' && lv) renderPlay(c, lv);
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
    resultT += dt;
    if (shot && lv && shot.state === 'fly') {
      acc += Math.min(dt, 0.05);
      let k = 0;
      while (acc >= DT && shot.state === 'fly') {
        acc -= DT;
        const e = advance(lv, shot);
        if (k++ % 3 === 0) shot.trail.push({ x: shot.x, y: shot.y });
        if (e === 'crystal') {
          beep(snd(), 1568, 90, 'triangle', 0.05);
          burst(shot.x, shot.y + OY, 14, '#facc15');
        } else if (e === 'warp') {
          beep(snd(), 660, 200, 'sine', 0.05);
          shot.trail = [];
          burst(shot.x, shot.y + OY, 16, '#c084fc');
        }
        if (shot.state !== 'fly') onEnd();
      }
      if (shot.trail.length > 500) shot.trail.splice(0, shot.trail.length - 500);
    }
    if (shot && shot.state !== 'fly' && shot.state !== 'home' && resultT > 1.2) shot = null;
    for (const p of parts) {
      p.life += dt * 1.3;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
    }
    parts = parts.filter((p) => p.life < 1);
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
    lv = null;
    shot = null;
    ended = false;
    lastStatus = '';
    focus = Math.max(0, prog.stars.findIndex((st) => !st));
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV)
    Object.assign(window, {
      __sling: () => ({
        lv,
        shot,
        prog,
        setAim: (a: number, p: number) => {
          angle = a;
          power = p;
        },
      }),
    });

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
          if (phase !== 'play' || !lv) return;
          if (shot && shot.state === 'fly') {
            if (boost(shot)) {
              beep(snd(), 520, 120, 'sawtooth', 0.04);
              burst(shot.x, shot.y + OY, 10, '#fde047', 80);
            }
            return;
          }
          if (shot && shot.state === 'home') return;
          drag = { x: a.x, y: a.y };
        } else if (a.phase === 'move' && drag) {
          const dx = drag.x - a.x;
          const dy = drag.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 6) {
            angle = Math.atan2(dy, dx);
            power = Math.min(1, d / MAX_PULL);
          }
        } else if (a.phase === 'up' && drag) {
          const moved = Math.hypot(drag.x - a.x, drag.y - a.y) > 6;
          drag = null;
          if (moved) launch();
        }
        return;
      }
      kb = true;
      if (phase === 'play' && lv && !(shot && shot.state === 'home')) {
        if (shot && shot.state === 'fly') {
          if (a.type === 'primary' && boost(shot)) beep(snd(), 520, 120, 'sawtooth', 0.04);
          return;
        }
        if (a.type === 'direction' && a.pressed) {
          if (a.dir === 'left') angle -= 0.02;
          else if (a.dir === 'right') angle += 0.02;
          else if (a.dir === 'up') power = Math.min(1, power + 0.02);
          else power = Math.max(0.1, power - 0.02);
        } else if (a.type === 'primary') launch();
        else if (a.type === 'key') {
          phase = 'menu';
          lv = null;
          shot = null;
          focus = 0;
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        const st = phase === 'menu' ? (a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : a.dir === 'up' ? -5 : 5) : a.dir === 'up' || a.dir === 'left' ? -1 : 1;
        focus = (((focus + st) % n) + n) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(focus, hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => loop.stop(),
  };
}
