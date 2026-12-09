import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BALL_R,
  CLUBS,
  createMatch,
  createSeason,
  finishRound,
  GOAL_W,
  HALF,
  myFixture,
  P_R,
  PH,
  position,
  PW,
  seasonScore,
  secondHalf,
  standings,
  step,
  teamFor,
  train,
  TRAIN_COST,
  type Ev,
  type Input,
  type Match,
  type Season,
  type Stats,
} from './logic';

export const W = 360;
export const H = 640;
const OX = 20;
const OY = 56;
const BTN_Y = OY + PH + 6;

export default function createPitchside(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `pitchside:season:${diff()}`;
  let s: Season = createSeason(Date.now() | 0, diff());
  let m: Match | null = null;
  let flip = false; // true when we play away (our team is drawn as team 0 regardless)
  const restored = new Set<string>();
  let time = 0;
  let stick: { ox: number; oy: number; x: number; y: number; id: number } | null = null;
  const held = { up: false, down: false, left: false, right: false };
  let pressPass = false;
  let pressShoot = false;
  let banner: { text: string; col: string; life: number } | null = null;
  let confetti: { x: number; y: number; vx: number; vy: number; col: string; life: number }[] = [];
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  const trail: { x: number; y: number }[] = [];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), ended ? null : s);
  const status = () => {
    ctx.onScore(seasonScore(s));
    const st = S.status(Math.min(s.round + 1, s.fixtures.length), position(s));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const kickOff = () => {
    const f = myFixture(s);
    flip = !f.home;
    m = createMatch(teamFor(s, 0), teamFor(s, f.vs), (s.seed ^ (s.round * 7717)) | 0);
    s.phase = 'match';
    banner = null;
    confetti = [];
    beep(snd(), 1568, 300, 'square', 0.04);
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'goal') {
        const ours = e.team === 0;
        banner = { text: ours ? S.goal : S.conceded, col: ours ? '#fde047' : '#fca5a5', life: 0 };
        if (ours) {
          for (let k = 0; k < 5; k++) beep(snd(), 523 * 2 ** (k / 4), 160, 'triangle', 0.06);
          haptic(ctx.settings.vibration, [40, 40, 80]);
          if (!rm())
            for (let k = 0; k < 50; k++)
              confetti.push({ x: W / 2, y: OY + 60, vx: (Math.random() - 0.5) * 300, vy: Math.random() * -200, col: ['#fde047', '#3b82f6', '#fff', '#ef4444'][k % 4]!, life: 0 });
        } else beep(snd(), 196, 400, 'sawtooth', 0.05);
      } else if (e.t === 'shot') beep(snd(), 260, 80, 'square', 0.05);
      else if (e.t === 'pass') beep(snd(), 520, 30, 'triangle', 0.025);
      else if (e.t === 'tackle') beep(snd(), 160, 60, 'sawtooth', 0.03);
      else if (e.t === 'save') {
        beep(snd(), 880, 60, 'square', 0.04);
        banner = { text: '🧤', col: '#fff', life: 1.2 };
      } else if (e.t === 'post') beep(snd(), 1200, 120, 'triangle', 0.05);
      else if (e.t === 'whistle') {
        beep(snd(), 1568, 180, 'square', 0.04);
        beep(snd(), 1568, 400, 'square', 0.04);
      }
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
    c.fillStyle = 'rgba(255,255,255,0.15)';
    roundRectPath(c, x, y, w, h / 2, 10);
    c.fill();
    if (kb && hits.length === focus) {
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      roundRectPath(c, x, y, w, h, 10);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '900 14px system-ui, sans-serif', '#fff', 'center', w - 8);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };
  const kit = (c: CanvasRenderingContext2D, x: number, y: number, col: string, col2: string, r = 7) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = col2;
    c.fillRect(x - 1.5, y - r + 1, 3, r * 2 - 2);
  };

  const drawPitch = (c: CanvasRenderingContext2D) => {
    for (let k = 0; k < 10; k++) {
      c.fillStyle = k % 2 ? '#15803d' : '#16a34a';
      c.fillRect(OX, OY + (k * PH) / 10, PW, PH / 10 + 0.5);
    }
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 2;
    c.strokeRect(OX + 1, OY + 1, PW - 2, PH - 2);
    c.beginPath();
    c.moveTo(OX, OY + PH / 2);
    c.lineTo(OX + PW, OY + PH / 2);
    c.stroke();
    c.beginPath();
    c.arc(OX + PW / 2, OY + PH / 2, 42, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(OX + PW / 2, OY + PH / 2, 3, 0, Math.PI * 2);
    c.fill();
    for (const top of [true, false]) {
      const y = top ? OY : OY + PH;
      const d = top ? 1 : -1;
      c.strokeRect(OX + PW / 2 - 90, top ? y : y - 70, 180, 70);
      c.strokeRect(OX + PW / 2 - 50, top ? y : y - 28, 100, 28);
      c.beginPath();
      c.arc(OX + PW / 2, y + d * 70, 26, top ? 0 : Math.PI, top ? Math.PI : Math.PI * 2);
      c.stroke();
      // Goal with net.
      const gy = top ? y - 14 : y;
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.fillRect(OX + PW / 2 - GOAL_W / 2, gy, GOAL_W, 14);
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 1;
      for (let k = 0; k <= GOAL_W; k += 8) {
        c.beginPath();
        c.moveTo(OX + PW / 2 - GOAL_W / 2 + k, gy);
        c.lineTo(OX + PW / 2 - GOAL_W / 2 + k, gy + 14);
        c.stroke();
      }
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(OX + PW / 2 - GOAL_W / 2, y);
      c.lineTo(OX + PW / 2 - GOAL_W / 2, gy + (top ? 0 : 14));
      c.moveTo(OX + PW / 2 + GOAL_W / 2, y);
      c.lineTo(OX + PW / 2 + GOAL_W / 2, gy + (top ? 0 : 14));
      c.stroke();
      c.lineWidth = 2;
    }
  };

  const renderMatch = (c: CanvasRenderingContext2D, mm: Match) => {
    c.fillStyle = '#052e16';
    c.fillRect(0, 0, W, H);
    // Crowd stands along the sides.
    for (let y = OY; y < OY + PH; y += 8)
      for (const x of [4, W - 12]) {
        c.fillStyle = ['#64748b', '#94a3b8', '#3b82f6', '#ef4444'][Math.floor((y * 7 + x) % 4)]!;
        c.fillRect(x + (rm() ? 0 : Math.sin(time * 6 + y) * (mm.phase === 'goal' ? 2 : 0.4)), y, 8, 5);
      }
    drawPitch(c);
    const sx = (x: number) => OX + x;
    const sy = (y: number) => OY + y;
    // Ball trail.
    c.fillStyle = 'rgba(255,255,255,0.25)';
    trail.forEach((t, i) => {
      c.globalAlpha = (i / trail.length) * 0.4;
      c.beginPath();
      c.arc(sx(t.x), sy(t.y), BALL_R * 0.8, 0, Math.PI * 2);
      c.fill();
    });
    c.globalAlpha = 1;
    // Players.
    const order = mm.players.map((p, i) => ({ p, i })).sort((a, b) => a.p.y - b.p.y);
    for (const { p, i } of order) {
      const team = mm.teams[p.team];
      const x = sx(p.x);
      const y = sy(p.y);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.beginPath();
      c.ellipse(x + 2, y + 4, P_R, P_R * 0.5, 0, 0, Math.PI * 2);
      c.fill();
      if (i === mm.control) {
        c.strokeStyle = '#fde047';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(x, y, P_R + 5, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#fde047';
        c.beginPath();
        c.moveTo(x, y - P_R - 9);
        c.lineTo(x - 5, y - P_R - 16);
        c.lineTo(x + 5, y - P_R - 16);
        c.fill();
      }
      const keeper = p.n === 0;
      const run = Math.hypot(p.vx, p.vy) > 20 && !rm() ? Math.sin(time * 18 + i) * 2.5 : 0;
      // Legs.
      c.strokeStyle = '#1f2937';
      c.lineWidth = 3;
      const fx = Math.cos(p.face);
      const fy = Math.sin(p.face);
      c.beginPath();
      c.moveTo(x - fy * 3, y + fx * 3);
      c.lineTo(x - fy * 3 + fx * run, y + fx * 3 + fy * run);
      c.moveTo(x + fy * 3, y - fx * 3);
      c.lineTo(x + fy * 3 - fx * run, y - fx * 3 - fy * run);
      c.stroke();
      kit(c, x, y, keeper ? (p.team === 0 ? '#84cc16' : '#f472b6') : team.col, keeper ? '#111827' : team.col2, P_R - 1);
      if (p.slide > 0) {
        c.strokeStyle = 'rgba(255,255,255,0.5)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x - p.vx * 0.08, y - p.vy * 0.08);
        c.lineTo(x, y);
        c.stroke();
      }
      // Head.
      c.fillStyle = ['#fcd9b6', '#d4a373', '#8d5524', '#f1c27d', '#c68642'][(i * 3) % 5]!;
      c.beginPath();
      c.arc(x + fx * 2, y + fy * 2, 4, 0, Math.PI * 2);
      c.fill();
      if (p.stun > 0) text(c, '💫', x, y - 14, '10px system-ui, sans-serif', '#fff', 'center');
    }
    // Ball.
    const b = mm.ball;
    const lift = b.z * 10;
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath();
    c.ellipse(sx(b.x) + 2, sy(b.y) + 3, BALL_R, BALL_R * 0.6, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(sx(b.x), sy(b.y) - lift, BALL_R + b.z * 1.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#111827';
    c.beginPath();
    c.arc(sx(b.x) + Math.sin(time * 9) * 1.2, sy(b.y) - lift, 1.6, 0, Math.PI * 2);
    c.fill();
    // Joystick.
    if (stick) {
      c.strokeStyle = 'rgba(255,255,255,0.4)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(stick.ox, stick.oy, 40, 0, Math.PI * 2);
      c.stroke();
      const dx = stick.x - stick.ox;
      const dy = stick.y - stick.oy;
      const d = Math.min(40, Math.hypot(dx, dy));
      const a = Math.atan2(dy, dx);
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.beginPath();
      c.arc(stick.ox + Math.cos(a) * d, stick.oy + Math.sin(a) * d, 16, 0, Math.PI * 2);
      c.fill();
    }
    for (const p of confetti) {
      c.globalAlpha = Math.max(0, 1 - p.life);
      c.fillStyle = p.col;
      c.fillRect(p.x, p.y, 4, 6);
    }
    c.globalAlpha = 1;
    // Scoreboard.
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, W, OY - 4);
    const [t0, t1] = mm.teams;
    kit(c, 22, 26, t0.col, t0.col2, 9);
    kit(c, W - 22, 26, t1.col, t1.col2, 9);
    text(c, t0.name, 38, 18, '800 11px system-ui, sans-serif', '#e2e8f0', 'left', 110);
    text(c, t1.name, W - 38, 18, '800 11px system-ui, sans-serif', '#e2e8f0', 'right', 110);
    text(c, flip ? S.away : S.home, 38, 34, '600 9px system-ui, sans-serif', '#64748b', 'left');
    text(c, `${mm.score[0]}  –  ${mm.score[1]}`, W / 2, 20, '900 22px system-ui, sans-serif', '#fff', 'center');
    const secs = Math.floor((mm.half - 1) * 45 + (Math.min(mm.t, HALF) / HALF) * 45);
    text(c, `${secs}'`, W / 2, 41, '800 11px system-ui, sans-serif', '#86efac', 'center');
    // Buttons.
    const own = mm.ball.owner >= 0 && mm.players[mm.ball.owner]!.team === 0;
    if (mm.phase === 'play' || mm.phase === 'kickoff' || mm.phase === 'goal') {
      c.fillStyle = own ? '#2563eb' : '#b45309';
      roundRectPath(c, 12, BTN_Y, 160, H - BTN_Y - 8, 12);
      c.fill();
      text(c, own ? S.pass : S.tackle, 92, BTN_Y + (H - BTN_Y - 8) / 2, '900 16px system-ui, sans-serif', '#fff', 'center');
      c.globalAlpha = own ? 1 : 0.4;
      c.fillStyle = '#dc2626';
      roundRectPath(c, W - 172, BTN_Y, 160, H - BTN_Y - 8, 12);
      c.fill();
      text(c, S.shoot, W - 92, BTN_Y + (H - BTN_Y - 8) / 2, '900 16px system-ui, sans-serif', '#fff', 'center');
      c.globalAlpha = 1;
    }
    if (mm.phase === 'kickoff' && mm.half === 1 && mm.t === 0 && s.round === 0) {
      c.fillStyle = 'rgba(15,23,42,0.85)';
      roundRectPath(c, 30, OY + PH / 2 + 50, W - 60, 40, 10);
      c.fill();
      text(c, S.hint, W / 2, OY + PH / 2 + 70, '700 10px system-ui, sans-serif', '#f8fafc', 'center', W - 70);
    }
    if (banner) {
      const sc = rm() ? 1 : Math.min(1, banner.life * 4);
      c.globalAlpha = Math.max(0, Math.min(1, 2.2 - banner.life));
      text(c, banner.text, W / 2, OY + PH / 2 - 60, `900 ${Math.round(44 * sc)}px Georgia, serif`, banner.col, 'center');
      c.globalAlpha = 1;
    }
    if (mm.phase === 'halftime' || mm.phase === 'full') {
      c.fillStyle = 'rgba(2,6,23,0.8)';
      c.fillRect(0, 0, W, H);
      text(c, mm.phase === 'halftime' ? S.half : S.full, W / 2, 220, '900 30px Georgia, serif', '#e2e8f0', 'center');
      text(c, `${mm.score[0]} – ${mm.score[1]}`, W / 2, 270, '900 40px system-ui, sans-serif', '#fff', 'center');
      text(c, `🎯 ${mm.shots[0]} – ${mm.shots[1]}`, W / 2, 306, '700 12px system-ui, sans-serif', '#94a3b8', 'center');
      if (mm.phase === 'full') {
        const r = mm.score[0] > mm.score[1] ? S.won : mm.score[0] === mm.score[1] ? S.drew : S.lost;
        text(c, r, W / 2, 334, '800 14px system-ui, sans-serif', mm.score[0] > mm.score[1] ? '#86efac' : mm.score[0] === mm.score[1] ? '#fde047' : '#fca5a5', 'center');
      }
      button(c, 70, 370, W - 140, 52, mm.phase === 'halftime' ? S.secondHalf : S.continue, '#16a34a', () => {
        if (!m) return;
        if (m.phase === 'halftime') {
          secondHalf(m);
          beep(snd(), 1568, 300, 'square', 0.04);
        } else {
          finishRound(s, [m.score[0], m.score[1]]);
          m = null;
          focus = 0;
          save();
        }
      });
    }
  };

  const renderHub = (c: CanvasRenderingContext2D) => {
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#14532d');
    bg.addColorStop(1, '#052e16');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    for (let k = 0; k < 8; k++) {
      c.fillStyle = 'rgba(255,255,255,0.03)';
      c.fillRect(0, k * 80, W, 40);
    }
    const done = s.phase === 'done';
    text(c, done ? (position(s) === 1 ? S.champion : S.finished(position(s))) : S.matchday(s.round + 1, s.fixtures.length), W / 2, 26, '900 20px Georgia, serif', done && position(s) === 1 ? '#fde047' : '#ecfccb', 'center', W - 20);
    let y = 48;
    if (!done) {
      const f = myFixture(s);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      roundRectPath(c, 14, y, W - 28, 62, 12);
      c.fill();
      text(c, `${S.next} · ${f.home ? S.home : S.away}`, W / 2, y + 13, '700 10px system-ui, sans-serif', '#86efac', 'center');
      kit(c, 40, y + 40, CLUBS[0]!.col, CLUBS[0]!.col2, 11);
      kit(c, W - 40, y + 40, CLUBS[f.vs]!.col, CLUBS[f.vs]!.col2, 11);
      text(c, CLUBS[0]!.name, 58, y + 40, '800 12px system-ui, sans-serif', '#fff', 'left', 110);
      text(c, CLUBS[f.vs]!.name, W - 58, y + 40, '800 12px system-ui, sans-serif', '#fff', 'right', 110);
      text(c, 'v', W / 2, y + 40, '900 14px Georgia, serif', '#94a3b8', 'center');
      y += 72;
    } else y += 8;
    // Table.
    text(c, S.table, 18, y + 8, '800 12px system-ui, sans-serif', '#bbf7d0');
    const cx = [196, 220, 244, 268, 298, 330];
    S.cols.forEach((h, i) => text(c, h, cx[i]!, y + 8, '700 10px system-ui, sans-serif', '#94a3b8', 'center'));
    y += 18;
    standings(s).forEach((club, i) => {
      const r = s.table[club]!;
      const me = club === 0;
      c.fillStyle = me ? 'rgba(37,99,235,0.45)' : i % 2 ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.25)';
      c.fillRect(14, y, W - 28, 22);
      text(c, `${i + 1}`, 24, y + 11, '800 11px system-ui, sans-serif', '#e2e8f0', 'center');
      kit(c, 42, y + 11, CLUBS[club]!.col, CLUBS[club]!.col2, 6);
      text(c, CLUBS[club]!.name, 54, y + 11, `${me ? 900 : 700} 11px system-ui, sans-serif`, '#fff', 'left', 126);
      [r.p, r.w, r.d, r.l, r.gf - r.ga, r.pts].forEach((v, k) => text(c, `${k === 4 && v > 0 ? '+' : ''}${v}`, cx[k]!, y + 11, `${k === 5 ? 900 : 600} 11px system-ui, sans-serif`, k === 5 ? '#fde047' : '#e2e8f0', 'center'));
      y += 22;
    });
    y += 8;
    const lastR = s.results[s.results.length - 1];
    if (lastR) {
      text(c, `${S.last}: ${CLUBS[lastR.vs]!.name} ${lastR.score[0]}–${lastR.score[1]}`, W / 2, y + 6, '700 11px system-ui, sans-serif', lastR.score[0] > lastR.score[1] ? '#86efac' : lastR.score[0] === lastR.score[1] ? '#fde047' : '#fca5a5', 'center', W - 30);
      y += 18;
    }
    if (!done) {
      text(c, S.training(s.points), 18, y + 8, '800 12px system-ui, sans-serif', '#bbf7d0');
      y += 18;
      (['pace', 'shot', 'pass', 'tackle', 'keeper'] as (keyof Stats)[]).forEach((k) => {
        const v = s.stats[k];
        text(c, S.stats[k]!, 18, y + 14, '700 12px system-ui, sans-serif', '#e2e8f0', 'left', 80);
        for (let i = 0; i < 10; i++) {
          c.fillStyle = i < v ? '#22c55e' : 'rgba(255,255,255,0.12)';
          roundRectPath(c, 104 + i * 15, y + 8, 12, 12, 3);
          c.fill();
        }
        const cost = TRAIN_COST(v);
        button(c, W - 70, y + 2, 56, 24, `+ ${cost}`, '#15803d', () => {
          if (train(s, k)) {
            beep(snd(), 660 + v * 40, 60, 'triangle', 0.04);
            save();
          }
        }, { off: v >= 10 || s.points < cost, font: '800 12px system-ui, sans-serif' });
        y += 28;
      });
      button(c, 60, H - 66, W - 120, 52, S.play, '#2563eb', kickOff);
    } else {
      text(c, S.total(seasonScore(s)), W / 2, y + 30, '800 15px system-ui, sans-serif', '#e2e8f0', 'center');
      button(c, 60, H - 66, W - 120, 52, S.finish, '#16a34a', finish);
    }
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    if (m) renderMatch(c, m);
    else renderHub(c);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    ctx.onShareText?.(S.share(position(s), s.table[0]!.pts, seasonScore(s)));
    loop.stop();
    render();
    ctx.onGameOver(seasonScore(s));
  };

  const inputNow = (): Input => {
    let mx = 0;
    let my = 0;
    if (stick) {
      const dx = stick.x - stick.ox;
      const dy = stick.y - stick.oy;
      const d = Math.hypot(dx, dy);
      if (d > 8) {
        mx = dx / Math.max(d, 40);
        my = dy / Math.max(d, 40);
      }
    } else {
      mx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      my = (held.down ? 1 : 0) - (held.up ? 1 : 0);
    }
    const inp = { mx, my, pass: pressPass, shoot: pressShoot };
    pressPass = false;
    pressShoot = false;
    return inp;
  };

  const update = (dt: number) => {
    time += dt;
    if (m) {
      const before = m.phase;
      handle(step(m, Math.min(dt, 1 / 30), inputNow(), s.diff));
      if (before !== 'halftime' && m.phase === 'halftime') stick = null;
      const b = m.ball;
      if (b.owner < 0 && Math.hypot(b.vx, b.vy) > 150) trail.push({ x: b.x, y: b.y });
      else if (trail.length) trail.shift();
      if (trail.length > 8) trail.shift();
    }
    if (banner) {
      banner.life += dt;
      if (banner.life > 2.2) banner = null;
    }
    for (const p of confetti) {
      p.life += dt * 0.5;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    confetti = confetti.filter((p) => p.life < 1);
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Season | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.table) && saved.table.length === CLUBS.length && saved.phase !== 'done') {
      s = saved;
      s.phase = 'hub'; // a match in progress restarts from kick-off
    } else {
      s = createSeason(Date.now() | 0, diff());
      writeJSON(k, null);
    }
    m = null;
    stick = null;
    banner = null;
    confetti = [];
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __pitch: () => ({ s, m }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      stick = null;
      save();
    },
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
          if (!m || (m.phase !== 'play' && m.phase !== 'kickoff' && m.phase !== 'goal')) return;
          if (a.y >= BTN_Y) {
            if (a.x < W / 2) pressPass = true;
            else pressShoot = true;
            return;
          }
          stick = { ox: a.x, oy: a.y, x: a.x, y: a.y, id: 0 };
        } else if (a.phase === 'move' && stick) {
          stick.x = a.x;
          stick.y = a.y;
        } else if (a.phase === 'up') stick = null;
        return;
      }
      kb = true;
      if (m && (m.phase === 'play' || m.phase === 'kickoff' || m.phase === 'goal')) {
        if (a.type === 'direction') held[a.dir] = a.pressed;
        else if (a.type === 'primary') pressPass = true;
        else if (a.type === 'key') pressShoot = true;
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(focus, hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
