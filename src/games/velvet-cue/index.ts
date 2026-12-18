import type { Direction, Game as GameT, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  aimRay,
  aiShot,
  B,
  BR,
  canPlace,
  createGame,
  cue,
  groupOf,
  HEAD,
  L,
  next,
  POCKET,
  POCKETS,
  R,
  RIVALS,
  settle,
  shoot,
  T,
  type Ev,
  type Game,
} from './logic';

export const W = 360;
export const H = 640;
const BAR_Y = 592;
const COLS = ['#f8fafc', '#facc15', '#2563eb', '#dc2626', '#7c3aed', '#f97316', '#16a34a', '#7f1d1d', '#111827'];
const colOf = (n: number) => COLS[n === 0 ? 0 : n === 8 ? 8 : ((n - 1) % 8) + 1]!;

export default function createVelvetCue(ctx: GameContext): GameT {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `velvet-cue:save:${diff()}`;
  let g: Game = createGame(Date.now(), diff());
  const restored = new Set<string>();
  let angle = -Math.PI / 2;
  let power = 0;
  let mode: 'none' | 'aim' | 'power' | 'place' = 'none';
  const held = new Set<Direction>();
  let aiT = 0;
  let aiPlan: { angle: number; power: number } | null = null;
  let strike = 0;
  let toast = { text: '', t: 0 };
  let time = 0;
  let ended = false;
  let lastStatus = '';
  let felt: HTMLCanvasElement | null = null;
  let sparks: { x: number; y: number; life: number }[] = [];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const rival = () => RIVALS[g.rival]!;
  const say = (text: string, t = 1.8) => (toast = { text, t });
  const save = () => writeJSON(key(), g.phase === 'done' ? null : g);
  const myTurn = () => g.turn === 0 && g.phase === 'aim';
  const status = () => {
    ctx.onScore(g.score);
    const st = S.status(rival().name, g.frames[0], g.frames[1]);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const paintFelt = () => {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    const q = c.getContext('2d');
    if (!q) return c;
    q.scale(2, 2);
    q.fillStyle = '#1c1210';
    q.fillRect(0, 0, W, H);
    // Wooden frame.
    const wood = q.createLinearGradient(0, 0, W, 0);
    wood.addColorStop(0, '#5b2e12');
    wood.addColorStop(0.5, '#8a4a1f');
    wood.addColorStop(1, '#5b2e12');
    q.fillStyle = wood;
    roundRectPath(q, L - 22, T - 22, R - L + 44, B - T + 44, 18);
    q.fill();
    q.strokeStyle = 'rgba(0,0,0,0.25)';
    q.lineWidth = 1;
    for (let k = 0; k < 40; k++) {
      q.beginPath();
      const x = L - 20 + ((k * 37) % (R - L + 40));
      q.moveTo(x, T - 22);
      q.bezierCurveTo(x + 6, T + 100, x - 6, B - 100, x + 3, B + 22);
      q.stroke();
    }
    // Felt with a lamp-lit centre.
    q.fillStyle = '#0f6b46';
    q.fillRect(L - 8, T - 8, R - L + 16, B - T + 16);
    const lamp = q.createRadialGradient((L + R) / 2, (T + B) / 2, 30, (L + R) / 2, (T + B) / 2, 330);
    lamp.addColorStop(0, 'rgba(255,255,220,0.16)');
    lamp.addColorStop(1, 'rgba(0,0,0,0.45)');
    q.fillStyle = lamp;
    q.fillRect(L - 8, T - 8, R - L + 16, B - T + 16);
    for (let k = 0; k < 1800; k++) {
      q.fillStyle = k % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
      q.fillRect(L - 8 + ((k * 7919) % (R - L + 16)), T - 8 + ((k * 104729) % (B - T + 16)), 1, 1);
    }
    // Cushion lips.
    q.strokeStyle = '#0a5235';
    q.lineWidth = 6;
    q.strokeRect(L - 4, T - 4, R - L + 8, B - T + 8);
    // Head string and foot spot.
    q.strokeStyle = 'rgba(255,255,255,0.18)';
    q.lineWidth = 1;
    q.setLineDash([3, 4]);
    q.beginPath();
    q.moveTo(L, HEAD);
    q.lineTo(R, HEAD);
    q.stroke();
    q.setLineDash([]);
    q.fillStyle = 'rgba(255,255,255,0.3)';
    q.beginPath();
    q.arc((L + R) / 2, T + (B - T) * 0.3, 2, 0, Math.PI * 2);
    q.fill();
    // Diamonds on the rails.
    q.fillStyle = '#f5e6c8';
    for (let k = 1; k < 4; k++) {
      const x = L + ((R - L) * k) / 4;
      for (const y of [T - 15, B + 15]) {
        q.beginPath();
        q.moveTo(x, y - 3);
        q.lineTo(x + 2.5, y);
        q.lineTo(x, y + 3);
        q.lineTo(x - 2.5, y);
        q.fill();
      }
    }
    for (let k = 1; k < 8; k++) {
      if (k === 4) continue;
      const y = T + ((B - T) * k) / 8;
      for (const x of [L - 15, R + 15]) {
        q.beginPath();
        q.moveTo(x, y - 3);
        q.lineTo(x + 2.5, y);
        q.lineTo(x, y + 3);
        q.lineTo(x - 2.5, y);
        q.fill();
      }
    }
    for (const [px, py] of POCKETS) {
      q.fillStyle = '#2a1a0e';
      q.beginPath();
      q.arc(px, py, POCKET + 4, 0, Math.PI * 2);
      q.fill();
      const pg = q.createRadialGradient(px, py, 2, px, py, POCKET);
      pg.addColorStop(0, '#000');
      pg.addColorStop(1, '#141414');
      q.fillStyle = pg;
      q.beginPath();
      q.arc(px, py, POCKET, 0, Math.PI * 2);
      q.fill();
    }
    return c;
  };

  const ball = (q: CanvasRenderingContext2D, n: number, x: number, y: number, r = BR) => {
    q.fillStyle = 'rgba(0,0,0,0.35)';
    q.beginPath();
    q.arc(x + 1.5, y + 2.5, r, 0, Math.PI * 2);
    q.fill();
    q.save();
    q.beginPath();
    q.arc(x, y, r, 0, Math.PI * 2);
    q.clip();
    if (n >= 9) {
      q.fillStyle = '#f8fafc';
      q.fillRect(x - r, y - r, r * 2, r * 2);
      q.fillStyle = colOf(n);
      q.fillRect(x - r, y - r * 0.55, r * 2, r * 1.1);
    } else {
      q.fillStyle = colOf(n);
      q.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (n > 0) {
      q.fillStyle = '#f8fafc';
      q.beginPath();
      q.arc(x, y, r * 0.48, 0, Math.PI * 2);
      q.fill();
      q.fillStyle = '#111827';
      q.font = `800 ${r * 0.72}px system-ui, sans-serif`;
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillText(String(n), x, y + 0.5);
    }
    const sh = q.createRadialGradient(x - r * 0.4, y - r * 0.45, 0.5, x, y, r * 1.1);
    sh.addColorStop(0, 'rgba(255,255,255,0.85)');
    sh.addColorStop(0.25, 'rgba(255,255,255,0.1)');
    sh.addColorStop(1, 'rgba(0,0,0,0.35)');
    q.fillStyle = sh;
    q.fillRect(x - r, y - r, r * 2, r * 2);
    q.restore();
  };

  const text = (q: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    q.font = font;
    q.fillStyle = col;
    q.textAlign = align;
    q.textBaseline = 'middle';
    q.fillText(s, x, y, max);
  };

  const groupLabel = (p: number) => {
    const grp = g.groups[p];
    if (!grp) return S.open;
    const left = g.balls.some((b) => !b.down && groupOf(b.n) === grp);
    return left ? (grp === 'solid' ? S.solids : S.stripes) : S.eight;
  };

  const render = () => {
    const q = prepareContext(ctx.canvas, W, H);
    if (!q) return;
    if (!felt) felt = paintFelt();
    q.drawImage(felt, 0, 0, W, H);
    const c = cue(g);
    // Aim guide on your turn.
    const aiming = (myTurn() && !g.inHand) || (myTurn() && g.inHand && mode !== 'place');
    if (aiming && !c.down) {
      const hit = aimRay(g, angle);
      q.strokeStyle = 'rgba(255,255,255,0.55)';
      q.lineWidth = 1.5;
      q.setLineDash([5, 5]);
      q.beginPath();
      q.moveTo(c.x, c.y);
      q.lineTo(hit.x, hit.y);
      q.stroke();
      q.setLineDash([]);
      q.strokeStyle = 'rgba(255,255,255,0.7)';
      q.beginPath();
      q.arc(hit.x, hit.y, BR, 0, Math.PI * 2);
      q.stroke();
      if (hit.ball) {
        const ox = hit.ball.x - hit.x;
        const oy = hit.ball.y - hit.y;
        const od = Math.hypot(ox, oy) || 1;
        q.strokeStyle = 'rgba(253,224,71,0.8)';
        q.lineWidth = 2;
        q.beginPath();
        q.moveTo(hit.ball.x, hit.ball.y);
        q.lineTo(hit.ball.x + (ox / od) * 60, hit.ball.y + (oy / od) * 60);
        q.stroke();
      }
    }
    for (const b of g.balls) if (!b.down && b.n !== 0) ball(q, b.n, b.x, b.y);
    if (!c.down) {
      if (g.inHand && myTurn()) {
        q.strokeStyle = mode === 'place' ? '#fde047' : 'rgba(255,255,255,0.6)';
        q.lineWidth = 1.5;
        q.setLineDash([3, 3]);
        q.beginPath();
        q.arc(c.x, c.y, BR + 6 + (rm() ? 0 : Math.sin(time * 5) * 1.5), 0, Math.PI * 2);
        q.stroke();
        q.setLineDash([]);
      }
      ball(q, 0, c.x, c.y);
    }
    for (const s of sparks) {
      q.fillStyle = `rgba(255,255,255,${0.6 * (1 - s.life / 0.3)})`;
      q.beginPath();
      q.arc(s.x, s.y, 6 * (1 - s.life / 0.3) + 2, 0, Math.PI * 2);
      q.fill();
    }
    // Cue stick.
    const showCue = g.phase === 'aim' && !c.down && (g.turn === 1 ? aiPlan !== null : aiming);
    if (showCue) {
      const a = g.turn === 1 && aiPlan ? aiPlan.angle : angle;
      const pw = g.turn === 1 && aiPlan ? aiPlan.power * Math.min(1, aiT * 1.5) : power;
      const back = BR + 6 + pw * 50 - strike * 40;
      const x0 = c.x - Math.cos(a) * back;
      const y0 = c.y - Math.sin(a) * back;
      const x1 = x0 - Math.cos(a) * 250;
      const y1 = y0 - Math.sin(a) * 250;
      q.lineCap = 'round';
      q.strokeStyle = 'rgba(0,0,0,0.35)';
      q.lineWidth = 7;
      q.beginPath();
      q.moveTo(x0 + 3, y0 + 5);
      q.lineTo(x1 + 3, y1 + 5);
      q.stroke();
      const sg = q.createLinearGradient(x0, y0, x1, y1);
      sg.addColorStop(0, '#e0f2fe');
      sg.addColorStop(0.03, '#f5deb3');
      sg.addColorStop(0.6, '#c08a4a');
      sg.addColorStop(0.62, '#1f2937');
      sg.addColorStop(1, '#3f1d0b');
      q.strokeStyle = sg;
      q.lineWidth = 5;
      q.beginPath();
      q.moveTo(x0, y0);
      q.lineTo(x1, y1);
      q.stroke();
    }
    // HUD.
    q.fillStyle = 'rgba(12,8,6,0.92)';
    q.fillRect(0, 0, W, 46);
    const me = g.turn === 0;
    text(q, S.you, 12, 15, '800 14px system-ui, sans-serif', me ? '#fde047' : '#e5e7eb');
    text(q, groupLabel(0), 12, 33, '600 10.5px system-ui, sans-serif', '#a8a29e');
    text(q, rival().name, W - 12, 15, '800 14px system-ui, sans-serif', !me ? rival().col : '#e5e7eb', 'right');
    text(q, groupLabel(1), W - 12, 33, '600 10.5px system-ui, sans-serif', '#a8a29e', 'right');
    text(q, S.frames(g.frames[0], g.frames[1]), W / 2, 15, '900 16px system-ui, sans-serif', '#f8fafc', 'center');
    text(q, S.vs(g.rival + 1, RIVALS.length), W / 2, 33, '600 10px system-ui, sans-serif', '#a8a29e', 'center');
    // Potted balls rack along the bottom rail.
    const mine = g.groups[0];
    const pot = g.balls.filter((b) => b.down && b.n !== 0 && b.n !== 8);
    pot.forEach((b, i) => {
      const left = mine ? groupOf(b.n) === mine : groupOf(b.n) === 'solid';
      const k = pot.filter((o, j) => j < i && (mine ? groupOf(o.n) === mine : groupOf(o.n) === 'solid') === left).length;
      ball(q, b.n, left ? 56 + k * 15 : W - 56 - k * 15, B + 18, 5.5);
    });
    // Power bar or turn line.
    if (myTurn()) {
      q.fillStyle = 'rgba(0,0,0,0.5)';
      roundRectPath(q, 20, BAR_Y, W - 40, 34, 17);
      q.fill();
      if (power > 0) {
        const pg = q.createLinearGradient(20, 0, W - 20, 0);
        pg.addColorStop(0, '#22c55e');
        pg.addColorStop(0.6, '#facc15');
        pg.addColorStop(1, '#ef4444');
        q.fillStyle = pg;
        roundRectPath(q, 20, BAR_Y, Math.max(34, (W - 40) * power), 34, 17);
        q.fill();
      }
      text(q, g.breakShot && g.inHand ? S.breakHint : g.inHand && power === 0 ? S.inHand : S.power, W / 2, BAR_Y + 17, '700 11px system-ui, sans-serif', '#f8fafc', 'center', W - 60);
    } else if (g.phase === 'aim' || g.phase === 'roll') {
      text(q, g.turn === 1 ? S.theirTurn(rival().name) : S.yourTurn, W / 2, BAR_Y + 17, '700 13px system-ui, sans-serif', g.turn === 1 ? rival().col : '#fde047', 'center');
    }
    if (toast.t > 0) {
      q.globalAlpha = Math.min(1, toast.t * 2);
      q.fillStyle = 'rgba(0,0,0,0.6)';
      roundRectPath(q, 40, 300, W - 80, 40, 12);
      q.fill();
      text(q, toast.text, W / 2, 320, '800 15px system-ui, sans-serif', '#fef3c7', 'center', W - 96);
      q.globalAlpha = 1;
    }
    if (g.phase === 'frame' || g.phase === 'match' || g.phase === 'done') drawEnd(q);
  };

  const drawEnd = (q: CanvasRenderingContext2D) => {
    q.fillStyle = 'rgba(8,5,3,0.8)';
    q.fillRect(0, 0, W, H);
    const won = g.winner === 0;
    const title =
      g.phase === 'frame'
        ? won
          ? S.frameWon
          : S.frameLost
        : g.phase === 'done' && won
          ? S.champion
          : won
            ? S.matchWon(rival().name)
            : S.matchLost(rival().name);
    q.fillStyle = '#1f130c';
    roundRectPath(q, 30, 200, W - 60, 230, 18);
    q.fill();
    q.strokeStyle = '#b8862b';
    q.lineWidth = 2;
    q.stroke();
    text(q, title, W / 2, 248, '900 21px system-ui, sans-serif', won ? '#fde047' : '#fca5a5', 'center', W - 80);
    text(q, S.notes[g.note] ?? '', W / 2, 280, '600 13px system-ui, sans-serif', '#d6d3d1', 'center', W - 80);
    text(q, `${S.you} ${S.frames(g.frames[0], g.frames[1])} ${rival().name}`, W / 2, 316, '800 16px system-ui, sans-serif', '#f8fafc', 'center');
    q.fillStyle = won || g.phase === 'frame' ? '#15803d' : '#57534e';
    roundRectPath(q, 60, 352, W - 120, 52, 14);
    q.fill();
    const label = g.phase === 'frame' ? S.nextFrame : g.phase === 'match' && won ? S.nextMatch : S.finish;
    text(q, label, W / 2, 378, '900 16px system-ui, sans-serif', '#fff', 'center');
  };

  const fire = (a: number, p: number) => {
    if (!shoot(g, a, p)) return;
    beep(snd(), 200 + p * 200, 40, 'triangle', 0.05);
    haptic(ctx.settings.vibration, 10);
    power = 0;
    mode = 'none';
    strike = 0;
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    for (const s of sparks) s.life += dt;
    sparks = sparks.filter((s) => s.life < 0.3);
    if (myTurn()) {
      if (held.has('left')) angle -= dt * 0.5;
      if (held.has('right')) angle += dt * 0.5;
    }
    if (g.phase === 'aim' && g.turn === 1) {
      aiT += dt;
      if (!aiPlan && aiT > 0.7) {
        const plan = aiShot(g);
        aiPlan = { angle: plan.angle, power: plan.power };
        if (plan.cueAt) [cue(g).x, cue(g).y] = plan.cueAt;
        aiT = 0;
      } else if (aiPlan && aiT > 1.1) {
        fire(aiPlan.angle, aiPlan.power);
        aiPlan = null;
        aiT = 0;
      }
    }
    if (g.phase === 'roll') {
      const ev: Ev[] = [];
      const before = g.turn;
      settle(g, dt, ev);
      let clicks = 0;
      for (const e of ev) {
        if (e.t === 'hit' && clicks++ < 2) {
          beep(snd(), 1400, 25, 'sine', Math.min(0.06, e.v / 20000));
          if (e.v > 300) sparks.push({ x: e.x, y: e.y, life: 0 });
        } else if (e.t === 'rail') beep(snd(), 160, 30, 'sine', Math.min(0.04, e.v / 30000));
        else if (e.t === 'pot') {
          beep(snd(), 110, 120, 'triangle', 0.06);
          if (e.n !== 0) haptic(ctx.settings.vibration, 15);
        }
      }
      if (g.phase !== 'roll') {
        aiT = 0;
        if (g.phase === 'aim') {
          say(S.notes[g.note] ?? '', 1.6);
          if (g.turn !== before && g.turn === 0) angle = -Math.PI / 2;
        } else {
          const won = g.winner === 0;
          beep(snd(), won ? 880 : 220, 300, 'triangle');
          if (won) beep(snd(), 1320, 400, 'triangle');
        }
        save();
      }
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Game | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.balls) && saved.balls.length === 16 && saved.phase !== 'done' && RIVALS[saved.rival]) {
      g = saved;
      if (g.phase === 'roll') {
        // A shot cut off mid-roll: stop the balls where they are and resolve it.
        for (const b of g.balls) b.vx = b.vy = 0;
        settle(g, 1 / 60);
      }
      ctx.onContinue?.(g.rival + 1);
    } else {
      const snap = ctx.stage?.().data as Game | null | undefined;
      if (snap && Array.isArray(snap.balls) && snap.balls.length === 16 && RIVALS[snap.rival]) g = snap;
      else g = createGame(Date.now(), diff());
      writeJSON(k, null);
    }
    angle = -Math.PI / 2;
    power = 0;
    mode = 'none';
    aiPlan = null;
    aiT = 0;
    ended = false;
    lastStatus = '';
    toast = { text: '', t: 0 };
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __cue: () => g });

  const press = () => {
    if (g.phase === 'frame' || g.phase === 'match') {
      const rival = g.rival;
      next(g);
      if (g.rival !== rival) ctx.onStage?.(g.rival + 1, g);
      aiPlan = null;
      aiT = 0;
      angle = -Math.PI / 2;
      save();
      if ((g.phase as Game['phase']) !== 'done') return;
    }
    if (g.phase === 'done' && !ended) {
      ended = true;
      const beaten = g.rival + (g.winner === 0 && g.frames[0] >= 2 ? 1 : 0);
      writeJSON(key(), null);
      if (beaten === RIVALS.length) ctx.onStage?.(1);
      ctx.onShareText?.(S.share(beaten, g.score));
      loop.stop();
      render();
      ctx.onGameOver(g.score);
    }
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      mode = 'none';
      power = 0;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (g.phase === 'frame' || g.phase === 'match' || g.phase === 'done') {
        if ((a.type === 'pointer' && a.phase === 'up' && a.y > 340 && a.y < 420) || a.type === 'primary') press();
        return;
      }
      if (!myTurn()) return;
      const c = cue(g);
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          if (a.y >= BAR_Y - 14) {
            mode = 'power';
            power = Math.max(0, Math.min(1, (a.x - 30) / (W - 70)));
          } else if (g.inHand && Math.hypot(a.x - c.x, a.y - c.y) < 30) mode = 'place';
          else {
            mode = 'aim';
            angle = Math.atan2(a.y - c.y, a.x - c.x);
          }
        } else if (a.phase === 'move') {
          if (mode === 'power') power = Math.max(0, Math.min(1, (a.x - 30) / (W - 70)));
          else if (mode === 'aim') angle = Math.atan2(a.y - c.y, a.x - c.x);
          else if (mode === 'place' && canPlace(g, a.x, a.y)) {
            c.x = a.x;
            c.y = a.y;
          }
        } else if (a.phase === 'up') {
          if (mode === 'power' && power > 0.04) fire(angle, power);
          else if (mode === 'power') power = 0;
          mode = 'none';
        }
      } else if (a.type === 'direction') {
        if (a.pressed) held.add(a.dir);
        else held.delete(a.dir);
        if (a.pressed && a.dir === 'up') power = Math.min(1, power + 0.1);
        if (a.pressed && a.dir === 'down') power = Math.max(0, power - 0.1);
      } else if (a.type === 'primary') {
        fire(angle, power || 0.5);
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
