import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { best, clock, DANCES_PER_DAY, danceAngle, DAY_COUNT, dayDances, DAYS, daySeed, MAX_M, nectar, PATCH_M, place, starsFor, sunAzimuth, waggleSeconds, type Dance } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'waggle:career';
const COMB = { x: 10, y: 56, w: W - 20, h: 200 };
const MAP = { x: W / 2, y: 458, r: 128 };
const RUN_PX = 64;
const RETURN_S = 1.0;

type Screen = 'menu' | 'play' | 'summary';

export default function createWaggle(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const stars: number[] = new Array(DAY_COUNT).fill(0);
  let screen: Screen = 'menu';
  let day = 0;
  let dances: Dance[] = [];
  let di = 0;
  let got = 0;
  let guess: { x: number; y: number; n: number; at: number } | null = null;
  let aim = { x: 0, y: -500 };
  let danceT = 0;
  let trail: { x: number; y: number }[] = [];
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let restored = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const total = () => stars.reduce((a, b) => a + b, 0);
  const done = () => stars.filter((s) => s > 0).length;
  const unlocked = () => {
    const i = stars.findIndex((s) => s === 0);
    return i < 0 ? DAY_COUNT - 1 : i;
  };
  const save = () => {
    if (!ended) writeJSON(KEY, { stars });
  };
  const status = () => {
    ctx.onScore(total() * 100);
    const s = S.status(total(), done());
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const text = (t: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    t.font = font;
    t.fillStyle = col;
    t.textAlign = align;
    t.textBaseline = 'middle';
    t.fillText(s, x, y, max);
  };
  const button = (t: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, off = false) => {
    t.globalAlpha = off ? 0.35 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 14px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };
  const wrap = (t: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, lh: number, font: string, col: string) => {
    t.font = font;
    let line = '';
    let yy = y;
    for (const w of s.split(' ')) {
      const test = line ? `${line} ${w}` : w;
      if (t.measureText(test).width > maxW && line) {
        text(t, line, x, yy, font, col, 'center');
        line = w;
        yy += lh;
      } else line = test;
    }
    if (line) text(t, line, x, yy, font, col, 'center');
  };
  const toMap = (m: { x: number; y: number }) => ({ x: MAP.x + (m.x / MAX_M) * MAP.r, y: MAP.y + (m.y / MAX_M) * MAP.r });

  const drawBee = (t: CanvasRenderingContext2D, x: number, y: number, heading: number, s = 1, buzz = false) => {
    t.save();
    t.translate(x, y);
    t.rotate(heading);
    t.scale(s, s);
    t.fillStyle = 'rgba(255,255,255,0.65)';
    const flap = buzz && !rm() ? Math.sin(time * 60) * 0.4 : 0;
    t.beginPath();
    t.ellipse(-6, -2, 6, 3, -0.6 + flap, 0, Math.PI * 2);
    t.ellipse(6, -2, 6, 3, 0.6 - flap, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = '#facc15';
    t.beginPath();
    t.ellipse(0, 3, 5, 9, 0, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = '#1c1917';
    t.fillRect(-5, 2, 10, 2);
    t.fillRect(-5, 6, 10, 2);
    t.beginPath();
    t.arc(0, -7, 3.5, 0, Math.PI * 2);
    t.fill();
    t.restore();
  };

  /** The scout's figure of eight: a waggle run along the dance angle, then a loop back, alternating sides. */
  const dancer = (d: Dance) => {
    const dur = waggleSeconds(d.dist);
    const cycle = dur + RETURN_S;
    const n = Math.floor(danceT / cycle);
    const p = danceT - n * cycle;
    const a = (danceAngle(d) * Math.PI) / 180;
    const ux = Math.sin(a);
    const uy = -Math.cos(a);
    const cx = COMB.x + COMB.w / 2;
    const cy = COMB.y + COMB.h / 2 + 8;
    const sx = cx - (ux * RUN_PX) / 2;
    const sy = cy - (uy * RUN_PX) / 2;
    if (p < dur) {
      const f = p / dur;
      const wig = rm() ? 0 : Math.sin(p * 80) * 3.5;
      return { x: sx + ux * RUN_PX * f - uy * wig, y: sy + uy * RUN_PX * f + ux * wig, h: a, waggling: true, f };
    }
    // Return: a half circle from the end of the run back to its start.
    const f = (p - dur) / RETURN_S;
    const side = n % 2 ? 1 : -1;
    const ang = Math.PI * f;
    const mx = cx;
    const my = cy;
    const r = RUN_PX / 2;
    const ex = Math.cos(ang) * r;
    const ey = Math.sin(ang) * r * 0.8 * side;
    // Along the run (u) and across it (v).
    const x = mx + ux * ex - uy * ey;
    const y = my + uy * ex + ux * ey;
    return { x, y, h: a + Math.PI + (side * (Math.PI / 2 - ang)), waggling: false, f: 1 };
  };

  const renderComb = (t: CanvasRenderingContext2D, d: Dance) => {
    t.save();
    roundRectPath(t, COMB.x, COMB.y, COMB.w, COMB.h, 14);
    t.clip();
    t.fillStyle = '#b45309';
    t.fillRect(COMB.x, COMB.y, COMB.w, COMB.h);
    const r = 11;
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 18; col++) {
        const x = COMB.x + col * r * 1.75 + (row % 2) * r * 0.87;
        const y = COMB.y + row * r * 1.5;
        t.fillStyle = (row * 7 + col * 3) % 5 === 0 ? '#f59e0b' : '#d97706';
        t.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k + Math.PI / 6;
          const px = x + Math.cos(ang) * (r - 1.5);
          const py = y + Math.sin(ang) * (r - 1.5);
          if (k) t.lineTo(px, py);
          else t.moveTo(px, py);
        }
        t.fill();
      }
    }
    // Followers around the dancer.
    for (let k = 0; k < 7; k++) {
      const ang = (k / 7) * Math.PI * 2 + 0.4;
      const jig = rm() ? 0 : Math.sin(time * 3 + k) * 2;
      drawBee(t, COMB.x + COMB.w / 2 + Math.cos(ang) * 78 + jig, COMB.y + COMB.h / 2 + 8 + Math.sin(ang) * 66, ang + Math.PI / 2 + Math.PI, 0.9);
    }
    // The 'up' reference on teaching days, and the scout's fading trail.
    const cx = COMB.x + COMB.w / 2;
    if (DAYS[day]!.sunRay) {
      t.strokeStyle = 'rgba(255,255,255,0.35)';
      t.setLineDash([4, 5]);
      t.lineWidth = 1.5;
      t.beginPath();
      t.moveTo(cx, COMB.y + 6);
      t.lineTo(cx, COMB.y + COMB.h - 6);
      t.stroke();
      t.setLineDash([]);
    }
    trail.forEach((q, i) => {
      t.fillStyle = `rgba(254,243,199,${(i / trail.length) * 0.55})`;
      t.beginPath();
      t.arc(q.x, q.y, 2.2, 0, Math.PI * 2);
      t.fill();
    });
    const b = dancer(d);
    const glow = t.createRadialGradient(b.x, b.y, 2, b.x, b.y, 22);
    glow.addColorStop(0, 'rgba(254,240,138,0.55)');
    glow.addColorStop(1, 'rgba(254,240,138,0)');
    t.fillStyle = glow;
    t.fillRect(b.x - 22, b.y - 22, 44, 44);
    drawBee(t, b.x, b.y, b.h, 1.35, b.waggling);
    t.restore();
    text(t, S.up, COMB.x + 10, COMB.y + 14, '900 11px system-ui, sans-serif', '#fff7ed');
    // Stopwatch for the waggle run.
    const by = COMB.y + COMB.h + 14;
    const bw = W - 120;
    text(t, S.waggle, 14, by, '800 10px system-ui, sans-serif', '#fde68a');
    t.fillStyle = 'rgba(255,255,255,0.12)';
    t.fillRect(96, by - 5, bw, 10);
    const dur = waggleSeconds(d.dist);
    const shown = b.waggling ? b.f * dur : dur;
    t.fillStyle = '#facc15';
    t.fillRect(96, by - 5, (bw * shown) / (MAX_M * 0.001), 10);
    for (let s = 0; s <= 3; s++) {
      t.fillStyle = 'rgba(255,255,255,0.5)';
      t.fillRect(96 + (bw * s) / 3, by - 7, 1, 14);
    }
    if (DAYS[day]!.readout) text(t, S.metres(Math.round(d.dist / 100) * 100), W - 10, by, '800 11px system-ui, sans-serif', '#fde68a', 'right');
  };

  const renderMap = (t: CanvasRenderingContext2D, d: Dance) => {
    const rule = DAYS[day]!;
    const g = t.createRadialGradient(MAP.x, MAP.y, 10, MAP.x, MAP.y, MAP.r);
    g.addColorStop(0, '#4ade80');
    g.addColorStop(1, '#15803d');
    t.fillStyle = g;
    t.beginPath();
    t.arc(MAP.x, MAP.y, MAP.r, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = 'rgba(20,83,45,0.35)';
    for (let k = 0; k < 90; k++) {
      const a = k * 2.4;
      const rr = ((k * 37) % 100) / 100;
      t.fillRect(MAP.x + Math.cos(a) * MAP.r * rr, MAP.y + Math.sin(a) * MAP.r * rr, 2, 3);
    }
    if (rule.rings) {
      t.strokeStyle = 'rgba(255,255,255,0.35)';
      t.lineWidth = 1;
      for (const m of [500, 1000]) {
        t.beginPath();
        t.arc(MAP.x, MAP.y, (m / MAX_M) * MAP.r, 0, Math.PI * 2);
        t.stroke();
        text(t, `${m} m`, MAP.x + 3, MAP.y - (m / MAX_M) * MAP.r + 7, '700 8px system-ui, sans-serif', 'rgba(255,255,255,0.7)');
      }
    }
    t.strokeStyle = '#14532d';
    t.lineWidth = 3;
    t.beginPath();
    t.arc(MAP.x, MAP.y, MAP.r, 0, Math.PI * 2);
    t.stroke();
    text(t, 'N', MAP.x, MAP.y - MAP.r - 10, '900 12px system-ui, sans-serif', '#e2e8f0', 'center');
    // The sun on the rim.
    const az = (sunAzimuth(d.t) * Math.PI) / 180;
    const sx = MAP.x + Math.sin(az) * (MAP.r + 10);
    const sy = MAP.y - Math.cos(az) * (MAP.r + 10);
    if (rule.sun) {
      if (rule.sunRay) {
        t.strokeStyle = 'rgba(253,224,71,0.6)';
        t.lineWidth = 2;
        t.setLineDash([5, 5]);
        t.beginPath();
        t.moveTo(MAP.x, MAP.y);
        t.lineTo(sx, sy);
        t.stroke();
        t.setLineDash([]);
      }
      t.fillStyle = '#fde047';
      t.beginPath();
      t.arc(sx, sy, 9, 0, Math.PI * 2);
      t.fill();
    } else text(t, '☁', MAP.x + MAP.r - 6, MAP.y - MAP.r + 4, '22px system-ui, sans-serif', '#e2e8f0', 'center');
    // Hive.
    t.fillStyle = '#92400e';
    roundRectPath(t, MAP.x - 9, MAP.y - 10, 18, 20, 5);
    t.fill();
    t.fillStyle = '#fbbf24';
    t.fillRect(MAP.x - 9, MAP.y - 3, 18, 3);
    if (guess) {
      const real = toMap(place(d.bearing, d.dist));
      const g2 = toMap(guess);
      // The patch, revealed.
      for (let k = 0; k < 6 + d.rich * 4; k++) {
        const a = k * 2.1;
        const rr = (((k * 53) % 100) / 100) * (PATCH_M / MAX_M) * MAP.r;
        t.fillStyle = ['#f472b6', '#c084fc', '#fde047', '#fb923c'][k % 4]!;
        t.beginPath();
        t.arc(real.x + Math.cos(a) * rr, real.y + Math.sin(a) * rr, 3, 0, Math.PI * 2);
        t.fill();
      }
      t.strokeStyle = '#fff';
      t.lineWidth = 1.5;
      t.setLineDash([3, 3]);
      t.beginPath();
      t.moveTo(g2.x, g2.y);
      t.lineTo(real.x, real.y);
      t.stroke();
      t.setLineDash([]);
      // Foragers flying out to the guess.
      const f = Math.min(1, (time - guess.at) / 1.2);
      for (let k = 0; k < 5; k++) {
        const ff = Math.max(0, f - k * 0.06);
        drawBee(t, MAP.x + (g2.x - MAP.x) * ff + k * 3, MAP.y + (g2.y - MAP.y) * ff - k * 2, Math.atan2(g2.y - MAP.y, g2.x - MAP.x) + Math.PI / 2, 0.45);
      }
      t.strokeStyle = '#fff';
      t.lineWidth = 2;
      t.beginPath();
      t.arc(g2.x, g2.y, 7, 0, Math.PI * 2);
      t.stroke();
    } else if (kb) {
      const a = toMap(aim);
      t.strokeStyle = '#fff';
      t.lineWidth = 2;
      t.beginPath();
      t.moveTo(a.x - 9, a.y);
      t.lineTo(a.x + 9, a.y);
      t.moveTo(a.x, a.y - 9);
      t.lineTo(a.x, a.y + 9);
      t.stroke();
    }
  };

  const renderPlay = (t: CanvasRenderingContext2D) => {
    t.fillStyle = '#1c1917';
    t.fillRect(0, 0, W, H);
    const d = dances[di]!;
    const rule = DAYS[day]!;
    text(t, S.day(day + 1), 12, 18, '900 17px Georgia, serif', '#fde68a');
    text(t, `🕐 ${clock(d.t)}`, 96, 18, '800 14px system-ui, sans-serif', '#fff');
    text(t, `${S.dance(di + 1, DANCES_PER_DAY)} · ${S.nectar(got)}`, 12, 40, '700 11px system-ui, sans-serif', '#e7e5e4');
    button(t, W - 50, 8, 40, 32, '☰', '#44403c', toMenu);
    renderComb(t, d);
    renderMap(t, d);
    const msgY = 296;
    if (guess) {
      text(t, guess.n ? S.got(guess.n) : S.miss, W / 2, msgY, '900 15px system-ui, sans-serif', guess.n ? '#facc15' : '#fca5a5', 'center');
      if (time - guess.at > 0.8) button(t, 80, H - 48, W - 160, 40, S.next, '#16a34a', nextDance);
    } else if (di === 0) {
      const intro = !rule.sun ? S.cloudyIntro : day < S.intro.length ? S.intro[day]! : '';
      if (intro) wrap(t, intro, W / 2, msgY - 8, W - 24, 14, '700 10px system-ui, sans-serif', '#fef3c7');
      else text(t, S.tap, W / 2, msgY, '700 11px system-ui, sans-serif', '#d6d3d1', 'center');
    } else if (!rule.sun) text(t, S.cloudy, W / 2, msgY, '700 11px system-ui, sans-serif', '#bae6fd', 'center');
    else text(t, S.tap, W / 2, msgY, '700 11px system-ui, sans-serif', '#d6d3d1', 'center');
  };

  const renderSummary = (t: CanvasRenderingContext2D) => {
    t.fillStyle = '#1c1917';
    t.fillRect(0, 0, W, H);
    const most = best(dances);
    const st = starsFor(got, most);
    text(t, S.dayDone, W / 2, 150, '900 26px Georgia, serif', '#fde68a', 'center');
    // A jar filling with honey.
    const f = Math.min(1, got / Math.max(1, most));
    t.fillStyle = 'rgba(255,255,255,0.12)';
    roundRectPath(t, W / 2 - 40, 190, 80, 110, 14);
    t.fill();
    t.fillStyle = '#f59e0b';
    roundRectPath(t, W / 2 - 36, 194 + 102 * (1 - f), 72, 102 * f, 10);
    t.fill();
    text(t, S.score(got, most), W / 2, 326, '800 14px system-ui, sans-serif', '#fff', 'center');
    for (let q = 0; q < 3; q++) text(t, '★', W / 2 + (q - 1) * 44, 370, '900 34px system-ui, sans-serif', q < st ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    if (!st) text(t, S.short, W / 2, 410, '700 12px system-ui, sans-serif', '#fca5a5', 'center', W - 20);
    if (st && day + 1 < DAY_COUNT) button(t, 60, 436, W - 120, 46, S.nextDay, '#16a34a', () => startDay(day + 1));
    button(t, 60, 492, W - 120, 40, S.retry, '#b45309', () => startDay(day));
    button(t, 60, 542, W - 120, 40, S.days, '#44403c', toMenu);
  };

  const renderMenu = (t: CanvasRenderingContext2D) => {
    t.fillStyle = '#1c1917';
    t.fillRect(0, 0, W, H);
    t.fillStyle = '#78350f';
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 14; col++) {
        const x = col * 28 + (row % 2) * 14;
        const y = row * 24;
        t.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k + Math.PI / 6;
          if (k) t.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
          else t.moveTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
        }
        t.fill();
      }
    }
    const bx = W / 2 + (rm() ? 0 : Math.sin(time * 1.3) * 80);
    drawBee(t, bx, 70 + (rm() ? 0 : Math.sin(time * 9) * 4), Math.PI / 2 * Math.sign(Math.cos(time * 1.3) || 1), 1.8, true);
    text(t, S.title, W / 2, 166, '900 30px Georgia, serif', '#fde68a', 'center');
    text(t, S.subtitle, W / 2, 192, '700 12px system-ui, sans-serif', '#fcd34d', 'center');
    text(t, `★ ${total()} / ${DAY_COUNT * 3}`, W / 2, 212, '800 13px system-ui, sans-serif', '#facc15', 'center');
    const open_ = unlocked();
    for (let i = 0; i < DAY_COUNT; i++) {
      const x = 20 + (i % 2) * 164;
      const y = 232 + Math.floor(i / 2) * 68;
      const can = i <= open_;
      t.fillStyle = can ? '#44403c' : 'rgba(255,255,255,0.05)';
      roundRectPath(t, x, y, 156, 60, 10);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#facc15';
        t.lineWidth = 3;
        t.stroke();
      }
      if (can) {
        text(t, `${S.day(i + 1)} ${DAYS[i]!.sun ? '☀' : '☁'}`, x + 12, y + 20, '800 14px system-ui, sans-serif', '#fff');
        for (let q = 0; q < 3; q++) text(t, '★', x + 18 + q * 16, y + 42, '900 13px system-ui, sans-serif', q < stars[i]! ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
      } else text(t, '🔒', x + 78, y + 30, '15px system-ui, sans-serif', '#a8a29e', 'center');
      hits.push({ x, y, w: 156, h: 60, off: !can, on: () => startDay(i) });
    }
    if (total() > 0) button(t, 120, H - 44, W - 240, 32, S.finish, '#44403c', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'menu') renderMenu(t);
    else if (screen === 'summary') renderSummary(t);
    else renderPlay(t);
  };

  const startDay = (i: number) => {
    day = i;
    dances = dayDances(createRng(daySeed(i)));
    di = 0;
    got = 0;
    guess = null;
    danceT = 0;
    trail = [];
    aim = { x: 0, y: -500 };
    screen = 'play';
    focus = -1;
  };
  const send = (mx: number, my: number) => {
    if (guess) return;
    const d = dances[di]!;
    const n = nectar(d, mx, my);
    got += n;
    guess = { x: mx, y: my, n, at: time };
    haptic(ctx.settings.vibration, 15);
    if (n) for (let q = 0; q < 3; q++) beep(snd(), 520 + q * 130 + n * 8, 90, 'sine', 0.04);
    else beep(snd(), 160, 160, 'triangle', 0.04);
    focus = 1; // the Next button, after ☰
  };
  const nextDance = () => {
    if (!guess) return;
    guess = null;
    danceT = 0;
    trail = [];
    if (di + 1 < DANCES_PER_DAY) {
      di++;
      focus = -1;
      return;
    }
    const st = starsFor(got, best(dances));
    stars[day] = Math.max(stars[day]!, st);
    save();
    screen = 'summary';
    focus = 0;
  };
  const toMenu = () => {
    screen = 'menu';
    focus = unlocked();
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, { stars });
    ctx.onShareText?.(S.share(total(), done()));
    loop.stop();
    render();
    ctx.onGameOver(total() * 100);
  };
  const update = (dt: number) => {
    time += dt;
    if (screen === 'play' && !guess) {
      const before = dances[di] ? dancer(dances[di]!).waggling : false;
      danceT += dt;
      const now = dancer(dances[di]!);
      trail.push({ x: now.x, y: now.y });
      if (trail.length > 70) trail.shift();
      // A soft buzz at the start of each waggle run.
      if (dances[di] && dancer(dances[di]!).waggling && !before) beep(snd(), 220, Math.round(waggleSeconds(dances[di]!.dist) * 1000), 'sawtooth', 0.012);
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < DAY_COUNT && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    restored = true;
    screen = 'menu';
    ended = false;
    lastStatus = '';
    focus = unlocked();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __waggle: () => ({ stars, startDay, send, nextDance, get d() { return dances[di]; }, place }) });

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
      const aiming = screen === 'play' && !guess;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase !== 'down') return;
        if (aiming && Math.hypot(a.x - MAP.x, a.y - MAP.y) <= MAP.r) {
          send(((a.x - MAP.x) / MAP.r) * MAX_M, ((a.y - MAP.y) / MAP.r) * MAX_M);
          return;
        }
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i]!;
          if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
            if (!h.off) h.on();
            return;
          }
        }
        return;
      }
      kb = true;
      if (aiming) {
        if (a.type === 'direction' && a.pressed) {
          const step = 50;
          aim.x += a.dir === 'left' ? -step : a.dir === 'right' ? step : 0;
          aim.y += a.dir === 'up' ? -step : a.dir === 'down' ? step : 0;
          const r = Math.hypot(aim.x, aim.y);
          if (r > MAX_M) aim = { x: (aim.x / r) * MAX_M, y: (aim.y / r) * MAX_M };
        } else if (a.type === 'primary') send(aim.x, aim.y);
        else if (a.type === 'key') toMenu();
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        // While the foragers fly out there is no Next button yet; don't fall back to ☰.
        if (screen === 'play' && focus >= hits.length) return;
        const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
