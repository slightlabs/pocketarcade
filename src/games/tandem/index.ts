import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BH, BW, CONTESTS, fly, GOAL, LEVELS, makeLevel, moverAt, newMatch, newProgress, PER_WORLD, R, respawn, rival, starsFor, step, stepMatch, TARGET, totalStars, unlocked, WORLDS, ZONE_R,
  type Contest, type Match, type Progress, type Rect, type Vec, type World,
} from './logic';

const W = 360;
const H = 640;
const TOP = 40;
const SAVE = 'tandem:progress';
const FONT = 'system-ui, sans-serif';
const KEY_SPEED = 270;
const CPU_SPEED = 210;
const HUE = ['#ef4444', '#2563eb'] as const;
const SKY = [['#7dd3fc', '#e0f2fe'], ['#fdba74', '#ffedd5'], ['#86efac', '#ecfccb'], ['#a5b4fc', '#e0e7ff'], ['#94a3b8', '#e2e8f0']] as const;

interface Hot extends Btn {
  id: string;
  label: string;
  on: () => void;
  fill?: string;
  bare?: boolean;
}
/** A finger steering a bird: the bird moves as the finger does, from wherever each began. */
interface Grab {
  bird: 0 | 1;
  fx: number;
  fy: number;
  bx: number;
  by: number;
  x: number;
  y: number;
}

export default function createTandem(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let pr: Progress = newProgress();
  let screen: 'map' | 'play' | 'contests' | 'match' = 'map';
  let lv = 0;
  let w: World = makeLevel(0);
  let match: Match | null = null;
  let cpu = false;
  let live = false;
  let drops = 0;
  let lostT = 0;
  let wonT = -1;
  let stars = 0;
  let worldDone = false;
  let toast = { text: '', t: 0 };
  let tipT = 0;
  let time = 0;
  let ended = false;
  let kb = false;
  let focus = '';
  let lastStatus = '';
  const grabs = new Map<number, Grab>();
  const pressed = new Map<number, string>();
  const keys: [Set<Direction>, Set<Direction>] = [new Set(), new Set()];
  const glide: [Vec, Vec] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  const puffs: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];
  const snd = () => ctx.settings.sound;

  const say = (s: string, t = 2.4) => (toast = { text: s, t });
  const score = () => totalStars(pr) * 10;
  const save = () => writeJSON(SAVE, pr);
  const status = () => {
    ctx.onScore(score());
    const st = screen === 'match' && match ? S.names[match.kind]! : screen === 'contests' ? S.contests : S.status(lv + 1, totalStars(pr));
    if (st !== lastStatus) ctx.onStatus?.((lastStatus = st));
  };
  const release = () => {
    grabs.clear();
    pressed.clear();
    keys[0].clear();
    keys[1].clear();
    for (const v of glide) v.x = v.y = 0;
  };
  /** Fingers that stay down carry on from where the birds are now. */
  const regrab = () => {
    for (const g of grabs.values()) Object.assign(g, { fx: g.x, fy: g.y, bx: w.birds[g.bird].x, by: w.birds[g.bird].y });
  };
  const burst = (p: Vec, c: string, n = 12) => {
    if (ctx.settings.reducedMotion) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      puffs.push({ x: p.x, y: p.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, t: 0.5, c });
    }
  };
  const restart = () => {
    w = makeLevel(lv);
    live = false;
    drops = 0;
    lostT = 0;
    wonT = -1;
    puffs.length = 0;
    regrab();
  };
  const open = (n: number) => {
    lv = n;
    pr.current = n;
    screen = 'play';
    toast.t = 0;
    tipT = S.tips[n] ? 8 : 0;
    release();
    restart();
    save();
  };
  const openMatch = (kind: Contest) => {
    match = newMatch(kind, Math.floor(Math.random() * 1e9));
    w = match.w;
    screen = 'match';
    live = false;
    puffs.length = 0;
    tipT = 6;
    release();
  };
  const toMap = () => {
    save();
    screen = 'map';
    toast.t = 0;
    wonT = -1;
    release();
    focus = `lv${pr.current}`;
  };
  const toContests = () => {
    screen = 'contests';
    match = null;
    release();
    focus = 'c0';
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
    release();
    stars = starsFor(drops, w.gems.filter((g) => g.got).length, w.gems.length);
    const first = pr.stars[lv] === 0;
    pr.stars[lv] = Math.max(pr.stars[lv]!, stars);
    const from = Math.floor(lv / PER_WORLD) * PER_WORLD;
    worldDone = first && pr.stars.slice(from, from + PER_WORLD).every((s) => s > 0);
    focus = 'next';
    haptic(ctx.settings.vibration, [20, 40, 20]);
    [523, 659, 784].forEach((f) => beep(snd(), f, 350, 'triangle', 0.04));
    save();
  };

  const buttons = (): Hot[] => {
    const out: Hot[] = [];
    const add = (id: string, x: number, y: number, bw: number, h: number, label: string, on: () => void, more: Partial<Hot> = {}) => out.push({ id, x, y, w: bw, h, label, on, ...more });
    if (screen === 'map') {
      for (let n = 0; n < LEVELS; n++) add(`lv${n}`, 14 + (n % PER_WORLD) * 56, 60 + Math.floor(n / PER_WORLD) * 98, 52, 58, String(n + 1), () => (unlocked(pr, n) ? open(n) : say(S.locked)), { bare: true });
      add('contests', 14, H - 78, W - 28, 62, '', toContests, { fill: '#be123c' });
    } else if (screen === 'contests') {
      CONTESTS.forEach((c, i) => add(`c${i}`, 14, 112 + i * 84, W - 28, 74, '', () => openMatch(c), { fill: '#1e3a8a' }));
      add('mode', 14, 52, W - 28, 46, `⇄ ${cpu ? S.cpu : S.two}`, () => (cpu = !cpu), { fill: '#be123c' });
      add('map', 14, H - 66, W - 28, 48, S.map, toMap);
    } else if (screen === 'match') {
      if (match!.winner >= 0) {
        add('rematch', 60, 372, W - 120, 52, S.rematch, () => openMatch(match!.kind), { fill: '#16a34a' });
        add('back', 60, 434, W - 120, 46, S.back, toContests);
      } else add('back', 115, 602, 130, 34, S.back, toContests);
    } else if (wonT >= 0) {
      const end = worldDone || lv === LEVELS - 1;
      add('next', 60, 372, W - 120, 52, end ? S.finish : S.next, () => (end ? finishWorld() : open(lv + 1)), { fill: '#16a34a' });
      add('again', 60, 434, W - 120, 46, S.again, restart);
    } else {
      add('map', 40, 602, 130, 34, S.map, toMap);
      add('restart', 190, 602, 130, 34, S.restart, restart);
    }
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
  const disc = (g: G, x: number, y: number, r: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const tri = (g: G, c: string, ...p: number[]) => {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
    g.closePath();
    g.fill();
  };

  const drawBird = (g: G, k: 0 | 1) => {
    const b = w.birds[k];
    const face = w.birds[1 - k]!.x >= b.x ? 1 : -1;
    const flap = ctx.settings.reducedMotion ? 0 : Math.sin(time * 22 + k) * 7;
    const c = HUE[k];
    const { x, y } = b;
    tri(g, k ? '#1e40af' : '#b91c1c', x - face * 2, y - 3, x - face * 24, y - 9 - flap, x - face * 12, y + 5);
    disc(g, x, y, 13, c);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.ellipse(x + face * 2, y + 5, 8, 6, 0, 0, 7);
    g.fill();
    // Told apart by shape too: one has a crest, the other a cap.
    if (k === 0) tri(g, '#b91c1c', x - 5, y - 11, x - 3, y - 22, x + 2, y - 13, x + 6, y - 20, x + 6, y - 11);
    else {
      g.fillStyle = '#fde047';
      g.beginPath();
      g.arc(x, y - 6, 10, Math.PI, 0);
      g.fill();
      g.fillRect(x + (face > 0 ? 0 : -15), y - 8, 15, 3);
    }
    tri(g, '#f59e0b', x + face * 11, y - 3, x + face * 20, y + 1, x + face * 11, y + 4);
    disc(g, x + face * 5, y - 2, 3.4, '#fff');
    disc(g, x + face * 6, y - 2, 1.8, '#0f172a');
  };
  const drawRope = (g: G) => {
    const [a, b] = w.birds;
    const p = w.ball;
    g.strokeStyle = '#7c2d12';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(a.x, a.y + 10);
    if (p.held) {
      const foot = p.y + R + 1;
      const slack = Math.max(0, w.rope - Math.hypot(a.x - p.x, a.y - foot) - Math.hypot(b.x - p.x, b.y - foot));
      const s = Math.min(26, slack * 0.45);
      g.quadraticCurveTo((a.x + p.x) / 2, (a.y + foot) / 2 + s + 6, p.x, foot);
      g.quadraticCurveTo((b.x + p.x) / 2, (b.y + foot) / 2 + s + 6, b.x, b.y + 10);
    } else {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      g.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 10 + Math.sqrt(Math.max(0, w.rope ** 2 - d * d)) * 0.85, b.x, b.y + 10);
    }
    g.stroke();
  };
  const drawParcel = (g: G, p: Vec) => {
    g.save();
    g.translate(p.x, p.y);
    g.rotate(Math.max(-0.6, Math.min(0.6, w.ball.vx / 500)));
    box(g, -R, -R, R * 2, R * 2, 5, '#d97706', '#78350f', 2);
    g.fillStyle = '#fef3c7';
    g.fillRect(-2, -R + 1, 4, R * 2 - 2);
    g.fillRect(-R + 1, -2, R * 2 - 2, 4);
    g.restore();
  };
  const spikes = (g: G, r: Rect) => {
    box(g, r.x, r.y, r.w, r.h, 3, '#7f1d1d');
    const flat = r.w >= r.h;
    const n = Math.max(1, Math.round((flat ? r.w : r.h) / 12));
    for (let i = 0; i < n; i++) {
      const a = ((flat ? r.w : r.h) * i) / n;
      const b = ((flat ? r.w : r.h) * (i + 1)) / n;
      const m = (a + b) / 2;
      if (flat) tri(g, '#f87171', r.x + a, r.y + r.h / 2, r.x + m, r.y - 3, r.x + b, r.y + r.h / 2, r.x + m, r.y + r.h + 3);
      else tri(g, '#f87171', r.x + r.w / 2, r.y + a, r.x - 3, r.y + m, r.x + r.w / 2, r.y + b, r.x + r.w + 3, r.y + m);
    }
  };

  const drawWorld = (g: G) => {
    const [hi, lo] = SKY[screen === 'match' ? 3 : Math.floor(lv / PER_WORLD)]!;
    const sky = g.createLinearGradient(0, 0, 0, BH);
    sky.addColorStop(0, hi);
    sky.addColorStop(1, lo);
    g.fillStyle = sky;
    g.fillRect(0, 0, BW, BH);
    for (let i = 0; i < 4; i++) {
      const x = ((i * 127 + (ctx.settings.reducedMotion ? 0 : time * (4 + i))) % 460) - 50;
      const y = 60 + i * 130;
      for (const [dx, r] of [[-18, 13], [0, 19], [20, 14]] as const) disc(g, x + dx, y, r, 'rgba(255,255,255,0.45)');
    }
    for (const r of w.storms) {
      box(g, r.x, r.y, r.w, r.h, 8, 'rgba(51,38,92,0.72)', '#312e81', 2);
      g.save();
      roundRectPath(g, r.x, r.y, r.w, r.h, 8);
      g.clip();
      for (let y = r.y + 30, i = 0; y < r.y + r.h; y += 62, i++) for (let x = r.x + 26 + (i % 2) * 24; x < r.x + r.w; x += 58) text(g, '⚡', x, y, `700 17px ${FONT}`, 'rgba(253,224,71,0.6)');
      g.restore();
    }
    for (const z of w.winds) {
      box(g, z.x, z.y, z.w, z.h, 6, 'rgba(255,255,255,0.25)');
      const along = Math.abs(z.fx) > Math.abs(z.fy);
      const s = Math.sign(along ? z.fx : z.fy);
      const len = along ? z.w : z.h;
      for (let i = 0; i < 10; i++) {
        const run = (ctx.settings.reducedMotion ? i * 37 : time * 130 + i * 37) % len;
        const q = s > 0 ? run : len - run;
        const side = ((i * 53) % ((along ? z.h : z.w) - 16)) + 8;
        const [x, y] = along ? [z.x + q, z.y + side] : [z.x + side, z.y + q];
        text(g, along ? (s > 0 ? '»' : '«') : s > 0 ? '↓' : '↑', x, y, `800 16px ${FONT}`, 'rgba(15,60,110,0.6)');
      }
    }
    for (const r of w.walls) box(g, r.x, r.y, r.w, r.h, 4, '#475569', '#1e293b');
    for (const r of w.spikes) spikes(g, r);
    for (const m of w.movers) {
      const r = moverAt(m, w.t);
      box(g, r.x, r.y, r.w, r.h, 5, '#facc15', '#854d0e', 2);
    }
    const bk = w.basket;
    if (bk) {
      box(g, bk.x, bk.y, bk.w, bk.h, 6, '#92400e', '#451a03', 2);
      g.fillStyle = '#fbbf24';
      for (let i = 0; i < 3; i++) g.fillRect(bk.x + 5, bk.y + 10 + i * 12, bk.w - 10, 3);
      const bob = ctx.settings.reducedMotion ? 0 : Math.sin(time * 4) * 4;
      if (wonT < 0) tri(g, '#16a34a', bk.x + bk.w / 2 - 9, bk.y - 22 + bob, bk.x + bk.w / 2 + 9, bk.y - 22 + bob, bk.x + bk.w / 2, bk.y - 8 + bob);
    }
    for (const q of w.gems) if (!q.got) {
      tri(g, '#0891b2', q.x, q.y - 12, q.x + 10, q.y, q.x, q.y + 12, q.x - 10, q.y);
      tri(g, '#a5f3fc', q.x, q.y - 12, q.x + 10, q.y, q.x - 3, q.y + 1);
    }
    if (screen === 'match' && match) drawContest(g, match);
    drawRope(g);
    if (lostT <= 0) drawParcel(g, w.ball);
    drawBird(g, 0);
    drawBird(g, 1);
    for (const p of puffs) {
      g.globalAlpha = p.t * 2;
      disc(g, p.x, p.y, 5, p.c);
      g.globalAlpha = 1;
    }
  };
  const drawContest = (g: G, m: Match) => {
    g.setLineDash([6, 8]);
    g.strokeStyle = 'rgba(15,23,42,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(BW / 2, 0);
    g.lineTo(BW / 2, BH);
    g.stroke();
    g.setLineDash([]);
    for (const k of [0, 1] as const) {
      const s = m.spots[k];
      const label = String(k + 1);
      if (m.kind === 'stars') {
        text(g, '★', s.x, s.y, `900 42px ${FONT}`, HUE[k]);
        text(g, label, s.x, s.y + 2, `800 13px ${FONT}`, '#fff');
      } else if (m.kind === 'bells') {
        g.fillStyle = HUE[k];
        g.beginPath();
        g.arc(s.x, s.y, 16, Math.PI, 0);
        g.lineTo(s.x + 20, s.y + 13);
        g.lineTo(s.x - 20, s.y + 13);
        g.fill();
        disc(g, s.x, s.y + 16, 4, '#fde047');
        text(g, label, s.x, s.y + 1, `800 14px ${FONT}`, '#fff');
      } else if (m.kind === 'zone') {
        g.strokeStyle = HUE[k];
        g.lineWidth = 5;
        g.beginPath();
        g.arc(s.x, s.y, ZONE_R, 0, 7);
        g.stroke();
        text(g, label, s.x, s.y - ZONE_R + 14, `800 15px ${FONT}`, HUE[k]);
      } else if (m.kind === 'goals') {
        const r = GOAL[k];
        box(g, r.x, r.y - 4, r.w, r.h + 8, 2, HUE[k]);
        text(g, label, r.x + r.w / 2 + (k ? -16 : 16), 24, `800 18px ${FONT}`, HUE[k]);
      }
    }
    if (m.kind === 'potato') {
      const side = w.ball.x < BW / 2 ? 0 : 1;
      g.fillStyle = `${HUE[side]}${m.fuse < 1.5 ? '55' : '22'}`;
      g.fillRect(side ? BW / 2 : 0, 0, BW / 2, BH);
      disc(g, BW / 2, 60, 25, m.fuse < 1.5 ? '#b91c1c' : '#1e293b');
      // The last moments are a surprise.
      text(g, m.fuse < 1.5 ? '!' : String(Math.ceil(m.fuse)), BW / 2, 61, `900 24px ${FONT}`, '#fff');
    }
  };

  const panel = (g: G, t: number) => {
    g.fillStyle = `rgba(15,23,42,${Math.min(0.6, t * 1.5)})`;
    g.fillRect(0, 0, W, H);
    box(g, 36, 206, W - 72, 294, 18, '#1e3a8a', '#fde047', 2);
  };
  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e3a8a');
    bg.addColorStop(1, '#0b1431');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const list = buttons();
    if (screen === 'map') {
      fit(g, `★ ${totalStars(pr)}/${LEVELS * 3}`, W / 2, 20, 200, 16, '#fde047');
      for (let k = 0; k < WORLDS; k++) text(g, `${k + 1} · ${S.worlds[k]!}`, 16, 48 + k * 98, `800 14px ${FONT}`, '#dbeafe', 'left');
      for (const b of list) {
        if (!b.id.startsWith('lv')) continue;
        const n = Number(b.id.slice(2));
        const can = unlocked(pr, n);
        const st = pr.stars[n]!;
        const here = n === pr.current;
        box(g, b.x, b.y, b.w, b.h, 10, st ? '#1d4ed8' : can ? '#2563eb' : '#15234d', here ? '#fde047' : 'rgba(255,255,255,0.18)', here ? 3 : 1);
        text(g, can ? b.label : '🔒', b.x + b.w / 2, b.y + (st ? 21 : b.h / 2), `800 ${can ? 18 : 14}px ${FONT}`, '#fff');
        if (st) text(g, '★'.repeat(st) + '☆'.repeat(3 - st), b.x + b.w / 2, b.y + 43, `700 12px ${FONT}`, '#fde047');
      }
    } else if (screen === 'contests') fit(g, S.contests, W / 2, 26, 240, 19, '#fff');
    else {
      g.save();
      g.beginPath();
      g.rect(0, TOP, W, BH);
      g.clip();
      g.translate(0, TOP);
      drawWorld(g);
      g.restore();
      if (screen === 'play') {
        fit(g, S.level(lv + 1), 62, 21, 110, 16, '#fff');
        fit(g, `◆ ${w.gems.filter((q) => q.got).length}/${w.gems.length}`, W / 2, 21, 80, 16, '#67e8f9');
        fit(g, S.drops(drops), W - 62, 21, 110, 15, drops ? '#fdba74' : '#bbf7d0');
      } else if (match) {
        const show = (n: number) => `${Math.floor(n)}/${TARGET[match!.kind]}`;
        for (const k of [0, 1] as const) {
          box(g, k ? W - 102 : 8, 5, 94, 30, 8, HUE[k]);
          fit(g, `${k + 1} · ${show(match.score[k])}`, k ? W - 55 : 55, 21, 84, 16, '#fff');
        }
        fit(g, `⏱ ${Math.ceil(match.left)}`, W / 2, 21, 100, 17, '#fff');
      }
      const tip = screen === 'match' ? S.rules[match!.kind] : S.tips[lv];
      const over = wonT >= 0 || (match?.winner ?? -1) >= 0;
      if (tip && tipT > 0 && !over && toast.t <= 0) {
        g.globalAlpha = Math.min(1, tipT);
        g.font = `700 13px ${FONT}`;
        const lines = Math.ceil(g.measureText(tip).width / (W - 80));
        const h = 12 + lines * 18;
        const y = TOP + (screen === 'match' ? BH - h - 12 : lv === 0 ? 384 : 8);
        box(g, 20, y, W - 40, h, 10, 'rgba(15,23,42,0.92)', '#fde047', 1);
        g.font = `700 13px ${FONT}`;
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        wrapText(g, tip, W / 2, y + 16, W - 64, 18);
        g.globalAlpha = 1;
      } else if (!live && !over) fit(g, S.ready, W / 2, TOP + BH - 20, W - 40, 14, '#0f172a');
    }
    if (screen === 'play' && wonT >= 0) {
      panel(g, wonT);
      fit(g, S.delivered, W / 2, 240, W - 100, 24, '#fff');
      for (let k = 0; k < 3; k++) text(g, k < stars ? '★' : '☆', W / 2 + (k - 1) * 52, 286, `900 42px ${FONT}`, k < stars ? '#fde047' : '#4b69b8');
      const got = w.gems.every((q) => q.got);
      fit(g, `${drops ? '✗' : '✓'} ${S.noDrops}    ${got ? '✓' : '✗'} ${S.allGems}`, W / 2, 338, W - 100, 14, '#dbeafe');
    } else if (screen === 'match' && match && match.winner >= 0) {
      panel(g, 1);
      const k = match.winner;
      fit(g, k === 2 ? S.draw : cpu ? (k === 0 ? S.you : S.cpuWins) : S.wins(k + 1), W / 2, 258, W - 100, 24, '#fff');
      fit(g, match.score.map(Math.floor).join(' – '), W / 2, 310, 200, 38, '#fde047');
    }
    for (const b of list) {
      if (!b.bare) {
        box(g, b.x, b.y, b.w, b.h, 10, b.fill ?? '#274690', 'rgba(255,255,255,0.3)');
        if (b.id === 'contests') {
          fit(g, `⚔ ${S.contests}`, W / 2, b.y + 22, b.w - 20, 18, '#fff');
          fit(g, S.contestsSub, W / 2, b.y + 44, b.w - 20, 13, '#fecdd3', 600);
        } else if (/^c\d$/.test(b.id)) {
          const c = CONTESTS[Number(b.id[1])]!;
          fit(g, S.names[c]!, W / 2, b.y + 24, b.w - 20, 18, '#fff');
          fit(g, S.rules[c]!, W / 2, b.y + 51, b.w - 18, 12.5, '#dbeafe', 600);
        } else fit(g, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 10, 15, '#fff');
      }
      if (kb && b.id === focus && menu()) {
        g.strokeStyle = '#fff';
        g.lineWidth = 3;
        roundRectPath(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 11);
        g.stroke();
      }
    }
    if (toast.t > 0) {
      box(g, 24, 500, W - 48, 34, 10, 'rgba(15,23,42,0.95)', '#fde047');
      fit(g, toast.text, W / 2, 518, W - 66, 13.5, '#fff', 700);
    }
  };

  // ---- time ----------------------------------------------------------------
  /** Screens worked by buttons alone, where arrow keys move the focus. */
  const menu = () => screen === 'map' || screen === 'contests' || wonT >= 0 || (match?.winner ?? -1) >= 0;
  const steer = (k: 0 | 1, dt: number) => {
    const b = w.birds[k];
    for (const g of grabs.values()) if (g.bird === k) return fly(w, k, { x: g.bx + (g.x - g.fx) * 1.25, y: g.by + (g.y - g.fy) * 1.25 }, dt);
    const d = keys[k];
    const dx = (d.has('right') ? 1 : 0) - (d.has('left') ? 1 : 0);
    const dy = (d.has('down') ? 1 : 0) - (d.has('up') ? 1 : 0);
    // Ease in and out, so a key press doesn't jerk the rope.
    const v = glide[k];
    const ease = Math.min(1, dt * 11);
    v.x += (dx * KEY_SPEED - v.x) * ease;
    v.y += (dy * KEY_SPEED - v.y) * ease;
    if (Math.abs(v.x) + Math.abs(v.y) > 1) fly(w, k, { x: b.x + v.x * dt, y: b.y + v.y * dt }, dt);
  };
  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    for (const p of puffs) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.t -= dt;
    }
    for (let i = puffs.length - 1; i >= 0; i--) if (puffs[i]!.t <= 0) puffs.splice(i, 1);
    status();
    if (wonT >= 0) wonT += dt;
    if (menu()) return;
    if (!live) {
      live = grabs.size > 0 || keys[0].size > 0 || keys[1].size > 0;
      if (!live) return;
    }
    tipT = Math.max(0, tipT - dt);
    if (lostT > 0) {
      lostT -= dt;
      if (lostT <= 0) {
        respawn(w);
        regrab();
      }
      return;
    }
    steer(0, dt);
    if (screen === 'match' && match) {
      if (cpu) {
        const to = rival(match, 1);
        const b = w.birds[1];
        const d = Math.hypot(to.x - b.x, to.y - b.y) || 1;
        const s = Math.min(1, (CPU_SPEED * dt) / d);
        fly(w, 1, { x: b.x + (to.x - b.x) * s, y: b.y + (to.y - b.y) * s }, dt);
      } else steer(1, dt);
      const at = { x: w.ball.x, y: Math.min(BH - 8, w.ball.y) };
      for (const e of stepMatch(match, dt)) {
        if (e === 'lost') {
          burst(at, '#64748b');
          beep(snd(), 150, 180, 'triangle', 0.05);
        } else {
          burst(at, HUE[e.player]);
          beep(snd(), e.player ? 620 : 780, 140, 'triangle', 0.05);
          haptic(ctx.settings.vibration, 15);
        }
      }
      if (match.winner >= 0) {
        release();
        focus = 'rematch';
        [523, 659, 784].forEach((f) => beep(snd(), f, 350, 'triangle', 0.04));
      }
      return;
    }
    steer(1, dt);
    for (const e of step(w, dt)) {
      if (e === 'gem') {
        burst(w.ball, '#22d3ee');
        beep(snd(), 880, 120, 'sine', 0.06);
      } else if (e === 'bump') beep(snd(), 130, 40, 'triangle', 0.04);
      else if (e === 'lost') {
        drops++;
        lostT = 0.7;
        burst({ x: w.ball.x, y: Math.min(BH - 8, w.ball.y) }, '#d97706', 16);
        beep(snd(), 150, 220, 'triangle', 0.06);
        haptic(ctx.settings.vibration, 40);
        return;
      } else if (e === 'home') return win();
    }
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = readJSON<Progress | null>(SAVE, null);
    pr = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS && saved.current >= 0 && saved.current < LEVELS ? saved : newProgress();
    screen = 'map';
    match = null;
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
  reset();

  const press = (id: string) => {
    const b = buttons().find((x) => x.id === id);
    if (!b) return;
    beep(snd(), 520, 25, 'triangle', 0.025);
    b.on();
    const now = buttons();
    if (!now.some((x) => x.id === focus)) focus = now[0]!.id;
  };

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
      if (a.type === 'direction' && !a.pressed) return void (keys[a.wasd ? 0 : 1].delete(a.dir), screen === 'match' && cpu && keys[0].delete(a.dir));
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        const id = a.id ?? 0;
        if (a.phase === 'down') {
          kb = false;
          const b = buttons().find((x) => hit(x, a.x, a.y));
          if (b) return void pressed.set(id, b.id);
          if (menu()) return;
          const busy = [...grabs.values()].map((x) => x.bird);
          let bird: 0 | 1 = a.x < W / 2 ? 0 : 1;
          if (busy.includes(bird) && !w.split) bird = bird ? 0 : 1;
          if (busy.includes(bird) || (screen === 'match' && cpu && bird === 1)) return;
          grabs.set(id, { bird, fx: a.x, fy: a.y, bx: w.birds[bird].x, by: w.birds[bird].y, x: a.x, y: a.y });
        } else if (a.phase === 'move') {
          const g = grabs.get(id);
          if (g) Object.assign(g, { x: a.x, y: a.y });
        } else {
          grabs.delete(id);
          const was = pressed.get(id);
          pressed.delete(id);
          const b = was && buttons().find((x) => x.id === was);
          if (b && hit(b, a.x, a.y)) press(b.id);
        }
        return;
      }
      if (a.type === 'direction') {
        kb = true;
        // One player against the computer may use either set of keys.
        if (!menu()) return void keys[a.wasd || (screen === 'match' && cpu) ? 0 : 1].add(a.dir);
        const list = buttons();
        focus = list[nextFocus(list, Math.max(0, list.findIndex((b) => b.id === focus)), a.dir)]!.id;
      } else if (a.type === 'primary') {
        kb = true;
        if (menu()) press(focus);
      } else if (a.type === 'key' && a.key === 'e') press('restart');
      else if (a.type === 'digit' && a.value === 0) press(screen === 'match' ? 'back' : 'map');
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
