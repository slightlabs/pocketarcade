import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BUMPERS,
  createTable,
  FLIP_LEN,
  FLIPPERS,
  H,
  LANE_X,
  LANES,
  launch,
  PLUNGE_Y,
  R,
  SEGS,
  SLING,
  STAR,
  step,
  TARGETS,
  W,
  type Table,
} from './logic';

export { W, H };
const SAVE = 'starfall-pinball:save';

export default function createStarfallPinball(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let t: Table = createTable();
  let restored = false;
  let time = 0;
  let charging = false;
  let flashes: { x: number; y: number; life: number; col: string }[] = [];
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let lit = new Map<string, number>();
  let toast = { text: '', t: 0 };
  let shake = 0;
  let ended = false;
  let endT = -1;
  let lastStatus = '';
  let ballNo = 1;
  let bg: HTMLCanvasElement | null = null;
  const fingers = new Map<number, number>();
  const keys = [false, false];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const say = (text: string, d = 1.8) => (toast = { text, t: d });
  const waiting = () => t.balls.some((b) => b.lane && b.y >= PLUNGE_Y - 1 && b.vy === 0);
  const status = () => {
    ctx.onScore(t.score);
    const st = S.status(ballNo, t.mult);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const burst = (x: number, y: number, col: string, n: number, sp = 160) => {
    for (let k = 0; k < (rm() ? 3 : n); k++) {
      const a = Math.random() * Math.PI * 2;
      const v = sp * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, col });
    }
  };
  const syncHeld = () => {
    const h = [keys[0]!, keys[1]!];
    for (const side of fingers.values()) if (side >= 0) h[side] = true;
    if (h[0] && !t.held[0]) beep(snd(), 180, 30, 'square', 0.025);
    if (h[1] && !t.held[1]) beep(snd(), 200, 30, 'square', 0.025);
    t.held = h;
  };

  // Static playfield art: deep space, nebula, guide lines and the rails.
  const paint = () => {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    const g = c.getContext('2d');
    if (!g) return c;
    g.scale(2, 2);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0b0629');
    sky.addColorStop(0.55, '#1a0b3d');
    sky.addColorStop(1, '#050314');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    for (const [x, y, r, col] of [
      [110, 200, 150, 'rgba(236,72,153,0.22)'],
      [260, 330, 170, 'rgba(56,189,248,0.18)'],
      [170, 470, 140, 'rgba(168,85,247,0.2)'],
    ] as const) {
      const n = g.createRadialGradient(x, y, 0, x, y, r);
      n.addColorStop(0, col);
      n.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = n;
      g.fillRect(0, 0, W, H);
    }
    for (let k = 0; k < 220; k++) {
      const x = (Math.sin(k * 91.7) * 0.5 + 0.5) * W;
      const y = (Math.sin(k * 37.3 + 1) * 0.5 + 0.5) * H;
      g.fillStyle = `rgba(255,255,255,${0.25 + (k % 5) * 0.12})`;
      g.fillRect(x, y, k % 11 ? 1 : 2, k % 11 ? 1 : 2);
    }
    // Flipper-zone arrows painted on the floor.
    g.strokeStyle = 'rgba(253,224,71,0.25)';
    g.lineWidth = 2;
    for (const [x, y] of [[120, 450], [220, 450]]) {
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(x! - 10, y! + k * 14);
        g.lineTo(x!, y! + 8 + k * 14);
        g.lineTo(x! + 10, y! + k * 14);
        g.stroke();
      }
    }
    // Plunger lane.
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(332, 200, 20, H - 200);
    g.lineCap = 'round';
    for (const s of SEGS) {
      const [x0, y0, x1, y1, , kick, tag] = s;
      g.strokeStyle = tag === SLING ? '#f472b6' : kick ? '#22d3ee' : '#7c3aed';
      g.lineWidth = tag === SLING ? 6 : 5;
      g.shadowColor = g.strokeStyle;
      g.shadowBlur = 8;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 1.2;
    for (const [x0, y0, x1, y1] of SEGS) {
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    return c;
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    shake = Math.max(0, shake - dt * 8);
    for (const [k, v] of lit) lit.set(k, Math.max(0, v - dt * 3));
    for (const f of flashes) f.life += dt;
    flashes = flashes.filter((f) => f.life < 0.5);
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    parts = parts.filter((p) => p.life < 0.8);
    if (charging) t.plunge = Math.min(1, t.plunge + dt * 1.1);
    const before = t.balls.length;
    const evs = step(t, dt);
    let bumps = 0;
    for (const e of evs) {
      if (e.t === 'bump') {
        if (bumps++ > 0) continue;
        lit.set(`b${e.x}`, 1);
        beep(snd(), 520 + Math.random() * 200, 50, 'square', 0.04);
        haptic(ctx.settings.vibration, 8);
        burst(e.x, e.y, '#38bdf8', 8, 120);
      } else if (e.t === 'sling') {
        lit.set(`s${e.x < W / 2 ? 0 : 1}`, 1);
        beep(snd(), 340, 50, 'sawtooth', 0.03);
      } else if (e.t === 'target') {
        beep(snd(), 760, 70, 'triangle', 0.04);
        burst(e.x, e.y, '#fde047', 10);
      } else if (e.t === 'bank') {
        say(S.calls.bank!);
        for (let k = 0; k < 5; k++) beep(snd(), 600 + k * 150, 80, 'triangle', 0.04);
      } else if (e.t === 'lane') {
        beep(snd(), 1000, 60, 'sine', 0.04);
      } else if (e.t === 'lanes') {
        say(S.calls.lanes!);
        beep(snd(), 1200, 200, 'triangle');
      } else if (e.t === 'star' || e.t === 'jackpot') {
        lit.set('star', 1);
        burst(e.x, e.y, '#f9a8d4', e.t === 'jackpot' ? 50 : 16, 200);
        if (e.t === 'jackpot') {
          say(S.calls.jackpot!, 2.2);
          shake = 1;
          haptic(ctx.settings.vibration, [30, 40, 60]);
          for (let k = 0; k < 4; k++) beep(snd(), 880 + k * 220, 120, 'triangle');
        } else beep(snd(), 1320, 90, 'sine', 0.05);
      } else if (e.t === 'saved') say(S.calls.saved!);
      else if (e.t === 'extra') {
        say(S.calls.extra!, 2.2);
        beep(snd(), 1568, 300, 'triangle');
      } else if (e.t === 'drain') {
        if (t.phase === 'play') {
          ballNo++;
          say(S.calls.drain!);
        }
        beep(snd(), 120, 400, 'sawtooth', 0.04);
        haptic(ctx.settings.vibration, 60);
      } else if (e.t === 'flip') {
        // Contact sparks only for a moving flipper.
        if (Math.random() < 0.3) burst(e.x, e.y, '#fef08a', 3, 80);
      } else if (e.t === 'wall') beep(snd(), 90, 20, 'square', 0.015);
      if (e.t !== 'flip' && e.t !== 'wall') flashes.push({ x: e.x, y: e.y, life: 0, col: e.t === 'target' ? '#fde047' : '#f0abfc' });
    }
    if (t.balls.length > before && before > 0) {
      say(S.calls.multiball!, 2.2);
      shake = 0.6;
    }
    status();
    if (t.phase === 'over' && endT < 0) {
      endT = 0;
      say(S.over, 3);
      writeJSON(SAVE, null);
      ctx.onShareText?.(S.share(t.score));
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.6 && !ended) {
        ended = true;
        loop.stop();
        render();
        ctx.onGameOver(t.score);
      }
    }
  };

  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left') => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
  };

  const glow = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a;
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.globalAlpha = 1;
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    if (!bg) bg = paint();
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * shake * 6, (Math.random() - 0.5) * shake * 6);
    g.drawImage(bg, 0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    // Slingshot glow.
    for (const side of [0, 1]) {
      const v = lit.get(`s${side}`) ?? 0;
      if (v > 0) glow(g, side ? 290 : 52, 475, 50, '#f472b6', v);
    }
    // Rollover lanes.
    LANES.forEach(([x, y], i) => {
      const on = t.lanes[i];
      glow(g, x, y, 24, on ? '#fde047' : '#6366f1', on ? 0.9 : 0.35 + 0.15 * Math.sin(time * 3 + i));
    });
    g.globalCompositeOperation = 'source-over';
    LANES.forEach(([x, y], i) => {
      g.fillStyle = t.lanes[i] ? '#fde047' : '#312e81';
      g.beginPath();
      g.moveTo(x, y - 7);
      g.lineTo(x + 6, y + 5);
      g.lineTo(x - 6, y + 5);
      g.closePath();
      g.fill();
    });
    // Multiplier lamps.
    for (let k = 1; k <= 5; k++) {
      const x = 116 + (k - 1) * 26;
      const on = t.mult >= k;
      g.fillStyle = on ? '#22d3ee' : 'rgba(34,211,238,0.15)';
      g.beginPath();
      g.arc(x, 520, 8, 0, Math.PI * 2);
      g.fill();
      text(g, `${k}×`, x, 520, '800 8px system-ui, sans-serif', on ? '#0c4a6e' : 'rgba(255,255,255,0.4)', 'center');
    }
    // Pop bumpers.
    for (const [x, y, r] of BUMPERS) {
      const v = lit.get(`b${x}`) ?? 0;
      g.globalCompositeOperation = 'lighter';
      glow(g, x, y, r * 2.4, '#38bdf8', 0.25 + v * 0.75);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.beginPath();
      g.arc(x + 2, y + 4, r, 0, Math.PI * 2);
      g.fill();
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
      gr.addColorStop(0, v > 0.3 ? '#fff' : '#e0f2fe');
      gr.addColorStop(0.5, '#0ea5e9');
      gr.addColorStop(1, '#1e3a8a');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r * (1 + v * 0.1), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#bae6fd';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, r * 0.55, 0, Math.PI * 2);
      g.stroke();
    }
    // Star target.
    const [sx, sy, sr] = STAR;
    const sv = lit.get('star') ?? 0;
    const jack = t.jackpot && t.balls.length > 1;
    g.globalCompositeOperation = 'lighter';
    glow(g, sx, sy, sr * 3, jack ? '#fde047' : '#f472b6', 0.3 + sv * 0.7 + (jack ? 0.3 * Math.sin(time * 8) : 0));
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = jack ? '#fde047' : '#f9a8d4';
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5 + (rm() ? 0 : time * 0.8);
      const rr = k % 2 ? sr * 0.5 : sr * 1.15;
      g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
    // Drop targets.
    TARGETS.forEach(([x, y], i) => {
      if (t.targets[i]) {
        g.fillStyle = '#fde047';
        g.fillRect(x - 3, y - 11, 7, 22);
        g.fillStyle = '#a16207';
        g.fillRect(x + 2, y - 11, 2, 22);
      } else {
        g.fillStyle = 'rgba(253,224,71,0.2)';
        g.fillRect(x - 3, y - 2, 7, 4);
      }
    });
    // Plunger.
    const py = PLUNGE_Y + R + 2 + t.plunge * 22;
    g.fillStyle = '#64748b';
    g.fillRect(LANE_X - 2, py, 4, H - py);
    g.fillStyle = '#e2e8f0';
    g.fillRect(LANE_X - 8, py, 16, 6);
    if (t.plunge > 0) {
      g.fillStyle = `hsl(${120 - t.plunge * 120}, 90%, 55%)`;
      g.fillRect(LANE_X - 8, H - 8 - t.plunge * 80, 16, t.plunge * 80);
    }
    // Flippers.
    FLIPPERS.forEach((f, i) => {
      const a = t.flip[i]!;
      const ex = f.x + Math.cos(a) * FLIP_LEN;
      const ey = f.y + Math.sin(a) * FLIP_LEN;
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(f.x + 2, f.y + 4);
      g.lineTo(ex + 2, ey + 4);
      g.stroke();
      g.strokeStyle = t.held[i] ? '#fef08a' : '#f8fafc';
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(f.x, f.y);
      g.lineTo(ex, ey);
      g.stroke();
      g.strokeStyle = '#ec4899';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(f.x, f.y);
      g.lineTo(f.x + (ex - f.x) * 0.85, f.y + (ey - f.y) * 0.85);
      g.stroke();
      g.fillStyle = '#831843';
      g.beginPath();
      g.arc(f.x, f.y, 4, 0, Math.PI * 2);
      g.fill();
    });
    // Balls: chrome with a reflection.
    for (const b of t.balls) {
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.beginPath();
      g.arc(b.x + 2, b.y + 3, R, 0, Math.PI * 2);
      g.fill();
      const gr = g.createRadialGradient(b.x - 3, b.y - 3, 0.5, b.x, b.y, R);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.45, '#cbd5e1');
      gr.addColorStop(1, '#475569');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(b.x, b.y, R, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    for (const f of flashes) glow(g, f.x, f.y, 30, f.col, 1 - f.life / 0.5);
    for (const p of parts) {
      g.globalAlpha = 1 - p.life / 0.8;
      g.fillStyle = p.col;
      g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.restore();
    // Backglass score.
    g.fillStyle = 'rgba(5,3,20,0.75)';
    g.fillRect(0, 0, W, 40);
    text(g, t.score.toLocaleString('en'), W / 2, 20, '900 22px ui-monospace, monospace', '#fde047', 'center');
    text(g, S.ball(ballNo, ballNo + t.left), 12, 20, '700 12px system-ui, sans-serif', '#c4b5fd');
    text(g, S.mult(t.mult), W - 12, 20, '900 14px system-ui, sans-serif', '#22d3ee', 'right');
    if (waiting() && t.score === 0) {
      text(g, S.hint, W / 2, 440, '700 12px system-ui, sans-serif', '#f8fafc', 'center');
      text(g, S.hint2, W / 2, 460, '600 11px system-ui, sans-serif', '#cbd5e1', 'center');
    }
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.font = '900 24px system-ui, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.7)';
      g.strokeText(toast.text, W / 2, 76);
      text(g, toast.text, W / 2, 76, '900 24px system-ui, sans-serif', '#f0abfc', 'center');
      g.globalAlpha = 1;
    }
  };

  const loop = createLoop(update, render, 1 / 60);

  const save = () => writeJSON(SAVE, t.phase === 'play' ? { t, ballNo } : null);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = restored ? null : readJSON<{ t: Table; ballNo: number } | null>(SAVE, null);
    restored = true;
    if (saved && saved.t?.phase === 'play' && Array.isArray(saved.t.balls)) {
      t = saved.t;
      ballNo = saved.ballNo;
      // Resume with the ball back on the plunger, so a reload never costs a ball.
      t.balls = [{ x: LANE_X, y: PLUNGE_Y, vx: 0, vy: 0, lane: true }];
    } else {
      t = createTable();
      ballNo = 1;
      writeJSON(SAVE, null);
    }
    t.held = [false, false];
    t.plunge = 0;
    fingers.clear();
    keys[0] = keys[1] = false;
    charging = false;
    parts = [];
    flashes = [];
    lit = new Map();
    toast = { text: '', t: 0 };
    endT = -1;
    ended = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __pin: () => t });

  const release = () => {
    if (!charging) return;
    charging = false;
    if (launch(t)) {
      beep(snd(), 300, 120, 'sawtooth', 0.04);
      haptic(ctx.settings.vibration, 20);
    } else t.plunge = 0;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      fingers.clear();
      keys[0] = keys[1] = false;
      t.held = [false, false];
      charging = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || endT >= 0) return;
      if (a.type === 'pointer') {
        const id = a.id ?? 0;
        if (a.phase === 'down') {
          // With a ball on the plunger, a touch pulls the plunger instead of a flipper.
          if (waiting() && !charging) {
            charging = true;
            fingers.set(id, -1);
          } else fingers.set(id, a.x < W / 2 ? 0 : 1);
        } else if (a.phase === 'up') {
          if (fingers.get(id) === -1) release();
          fingers.delete(id);
        }
        syncHeld();
      } else if (a.type === 'direction') {
        if (a.dir === 'left' || a.dir === 'right') {
          keys[a.dir === 'left' ? 0 : 1] = a.pressed;
          syncHeld();
        } else if (a.dir === 'down') {
          if (a.pressed && waiting()) charging = true;
          else if (!a.pressed) release();
        }
      } else if (a.type === 'primary') {
        if (waiting()) charging = true;
        else {
          keys[0] = keys[1] = true;
          syncHeld();
        }
      } else if (a.type === 'primaryUp') {
        if (charging) release();
        keys[0] = keys[1] = false;
        syncHeld();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
