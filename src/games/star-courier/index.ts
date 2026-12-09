import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  accept,
  buy,
  createCourier,
  createFight,
  DEADLINE,
  dock,
  endFight,
  flee,
  FUEL_PRICE,
  GOODS,
  holdSize,
  JUMP_DAYS,
  jump,
  maxHull,
  partCost,
  PARTS,
  pay,
  price,
  refuel,
  repair,
  repairCost,
  score,
  sell,
  sellPrice,
  stepFight,
  SYSTEMS,
  tankSize,
  upgrade,
  used,
  type Arrival,
  type CourierState,
  type Fight,
  type FightEv,
} from './logic';

export const W = 360;
export const H = 640;
const SAVE = 'star-courier:save';
const TAB_Y = 578;

type Scene = 'dock' | 'map' | 'warp' | 'fight' | 'report';
interface Btn { x: number; y: number; w: number; h: number; act: () => void; on: boolean }

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 5, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const money = (n: number) => `◆ ${Math.floor(n).toLocaleString('en-US')}`;

export default function createStarCourier(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let s: CourierState = createCourier(Date.now());
  let restored = false;
  let scene: Scene = 'dock';
  let tab = 0;
  let pick = -1;
  let fight: Fight | null = null;
  let arrival: Arrival | null = null;
  let report: string[] = [];
  let warpT = 0;
  let time = 0;
  let toast = { text: '', t: 0 };
  let shake = 0;
  let endT = -1;
  let ended = false;
  let focus = 0;
  let keyboard = false;
  let btns: Btn[] = [];
  let stick: { ax: number; ay: number; x: number; y: number } | null = null;
  const held = new Set<Direction>();
  let parts: { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string }[] = [];
  let rings: { x: number; y: number; t: number; big: boolean }[] = [];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;

  const say = (text: string, t = 2.2) => (toast = { text, t });
  const save = () => writeJSON(SAVE, s.phase === 'dock' ? s : null);
  const report_ = () => {
    ctx.onScore(score(s));
    ctx.onStatus?.(`${S.day(Math.min(s.day, DEADLINE), DEADLINE)} · ${money(s.credits)}`);
  };
  const tick = () => beep(snd(), 900, 25, 'square', 0.02);
  const after = () => {
    save();
    report_();
    if (s.phase !== 'dock') finish();
  };
  const finish = () => {
    if (endT >= 0) return;
    endT = 0;
    const won = s.phase === 'won';
    say(won ? S.won : (S.lost[s.lostWhy] ?? ''), 4);
    beep(snd(), won ? 1046 : 90, 700, 'triangle');
    ctx.onShareText?.(S.share(won, s.day, score(s)));
  };

  // ---------- flow ----------

  const arrive = () => {
    const r = dock(s, !!fight?.aceDown);
    if (fight?.over === 'won' && fight.loot) report.push(S.victory(fight.loot));
    if (fight?.over === 'won' && fight.aceDown) report.push(S.ace);
    if (fight?.over === 'fled') report.push(S.fled);
    if (r.delivered) report.push(S.delivered(r.delivered));
    if (r.bounty) report.push(S.bountyPaid(r.bounty));
    if (r.failed) report.push(S.failed(r.failed));
    fight = null;
    tab = 0;
    scene = report.length ? 'report' : 'dock';
    say(S.arrived(SYSTEMS[s.at]!.name));
    beep(snd(), 520, 120, 'triangle');
    after();
  };

  const doJump = (to: number) => {
    const a = jump(s, to);
    if (!a) return say(S.noFuel);
    arrival = a;
    report = [];
    scene = 'warp';
    warpT = 0;
    beep(snd(), 160, 600, 'sawtooth', 0.04);
    save();
  };

  const handleFight = (evs: FightEv[]) => {
    for (const e of evs) {
      if (e.t === 'shot') {
        if (e.mine) beep(snd(), 1400, 30, 'square', 0.015);
      } else if (e.t === 'hit') {
        for (let k = 0; k < (e.me ? 6 : 4); k++) {
          const a = Math.random() * Math.PI * 2;
          parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80, life: 0, max: 0.3, col: e.me ? (e.shield ? '#7dd3fc' : '#fb923c') : '#fde68a' });
        }
        if (e.me) {
          shake = Math.max(shake, e.shield ? 0.1 : 0.25);
          beep(snd(), e.shield ? 300 : 120, 70, 'sawtooth', 0.04);
          if (!e.shield) haptic(ctx.settings.vibration, 25);
        }
      } else if (e.t === 'boom') {
        rings.push({ x: e.x, y: e.y, t: 0, big: e.ace });
        const n = rm() ? 6 : e.ace ? 70 : 36;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2;
          const v = 40 + Math.random() * (e.ace ? 260 : 170);
          parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.5 + Math.random() * 0.7, col: ['#fde68a', '#fb923c', '#f87171', '#fff'][k % 4]! });
        }
        shake = 0.4;
        beep(snd(), 70, 400, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, 40);
      }
    }
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    shake = Math.max(0, shake - dt);
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    parts = parts.filter((p) => p.life < p.max);
    for (const r of rings) r.t += dt;
    rings = rings.filter((r) => r.t < 0.7);
    if (scene === 'warp') {
      warpT += dt;
      if (warpT > 1.3) {
        if (arrival?.pirates) {
          fight = createFight(s, arrival);
          scene = 'fight';
          say(arrival.ace ? S.ace : S.pirates(arrival.pirates), 2.5);
          beep(snd(), 330, 200, 'square', 0.03);
        } else arrive();
      }
    } else if (scene === 'fight' && fight) {
      let steer: number | null = null;
      let gas = held.has('up') ? 1 : 0;
      const turn = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      if (stick) {
        const dx = stick.x - stick.ax;
        const dy = stick.y - stick.ay;
        if (Math.hypot(dx, dy) > 8) {
          steer = Math.atan2(dy, dx);
          gas = Math.min(1, Math.hypot(dx, dy) / 40);
        }
      }
      handleFight(stepFight(s, fight, dt, steer, gas, turn));
      if (fight.over) {
        endFight(s, fight);
        if (fight.over === 'lost') {
          scene = 'fight';
          after();
        } else arrive();
      }
      report_();
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.4 && !ended) {
        ended = true;
        writeJSON(SAVE, null);
        loop.stop();
        render();
        ctx.onGameOver(score(s));
      }
    }
  };

  // ---------- drawing helpers ----------

  const btn = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, act: () => void, on = true, accent = '#2dd4bf') => {
    const i = btns.length;
    btns.push({ x, y, w, h, act, on });
    g.globalAlpha = on ? 1 : 0.4;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#1e2a4a');
    gr.addColorStop(1, '#131c36');
    g.fillStyle = gr;
    roundRectPath(g, x, y, w, h, 9);
    g.fill();
    g.strokeStyle = accent + '99';
    g.lineWidth = 1.2;
    g.stroke();
    if (keyboard && focus === i) {
      g.strokeStyle = '#fde047';
      g.lineWidth = 2.5;
      roundRectPath(g, x - 3, y - 3, w + 6, h + 6, 11);
      g.stroke();
    }
    g.fillStyle = '#e2e8f0';
    g.font = '700 12.5px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, x + w / 2, y + h / 2 + 1, w - 6);
    g.globalAlpha = 1;
  };
  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };

  const stars = (g: CanvasRenderingContext2D, ox: number, oy: number, hue: number) => {
    const bg = g.createRadialGradient(W * 0.7, H * 0.25, 20, W / 2, H / 2, 520);
    bg.addColorStop(0, `hsl(${hue},55%,16%)`);
    bg.addColorStop(0.5, `hsl(${hue + 40},45%,8%)`);
    bg.addColorStop(1, '#03040b');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    for (let layer = 1; layer <= 3; layer++) {
      const C = 90;
      const px = ox * layer * 0.25;
      const py = oy * layer * 0.25;
      const x0 = Math.floor(px / C) - 1;
      const y0 = Math.floor(py / C) - 1;
      g.fillStyle = layer === 3 ? '#fff' : layer === 2 ? '#cbd5e1' : '#64748b';
      for (let j = y0; j < y0 + H / C + 2; j++) for (let i = x0; i < x0 + W / C + 2; i++) {
        for (let k = 0; k < 2; k++) {
          const sx = i * C + hash(i * 3 + k, j + layer) * C - px;
          const sy = j * C + hash(j * 5 + k, i + layer * 7) * C - py;
          const z = layer * 0.6 + (rm() ? 0 : Math.sin(time * 3 + i + j * k) * 0.2);
          g.fillRect(sx, sy, z, z);
        }
      }
    }
  };

  const planet = (g: CanvasRenderingContext2D, x: number, y: number, r: number, hue: number, rings: boolean) => {
    const glow = g.createRadialGradient(x, y, r * 0.8, x, y, r * 1.5);
    glow.addColorStop(0, `hsla(${hue},80%,60%,0.35)`);
    glow.addColorStop(1, `hsla(${hue},80%,60%,0)`);
    g.fillStyle = glow;
    g.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
    const body = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    body.addColorStop(0, `hsl(${hue},60%,62%)`);
    body.addColorStop(0.7, `hsl(${hue + 10},55%,32%)`);
    body.addColorStop(1, `hsl(${hue + 20},60%,12%)`);
    g.fillStyle = body;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = `hsla(${hue + 30},50%,75%,0.12)`;
    for (let k = -3; k <= 3; k++) g.fillRect(x - r, y + k * r * 0.22 + Math.sin(k) * 4, r * 2, r * 0.08);
    g.restore();
    if (rings) {
      g.strokeStyle = `hsla(${hue + 40},60%,75%,0.5)`;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(x, y, r * 1.7, r * 0.35, -0.3, Math.PI * 0.95, Math.PI * 2.05);
      g.stroke();
    }
  };

  const ship = (g: CanvasRenderingContext2D, x: number, y: number, a: number, kind: 'me' | 'pirate' | 'ace', thrust: number, flash: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const sc = kind === 'ace' ? 1.4 : 1;
    g.scale(sc, sc);
    if (thrust > 0.05) {
      const fl = rm() ? 1 : 0.8 + Math.random() * 0.4;
      const fg = g.createLinearGradient(-8, 0, -8 - 22 * thrust * fl, 0);
      fg.addColorStop(0, kind === 'me' ? '#a5f3fc' : '#fdba74');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fg;
      g.beginPath();
      g.moveTo(-8, -4);
      g.lineTo(-8 - 22 * thrust * fl, 0);
      g.lineTo(-8, 4);
      g.fill();
    }
    const body = kind === 'me' ? ['#e2e8f0', '#64748b', '#22d3ee'] : kind === 'ace' ? ['#fbbf24', '#7c2d12', '#ef4444'] : ['#f87171', '#450a0a', '#fb923c'];
    g.fillStyle = flash > 0 ? '#fff' : body[1]!;
    g.beginPath();
    if (kind === 'me') {
      g.moveTo(14, 0);
      g.lineTo(-8, -11);
      g.lineTo(-4, 0);
      g.lineTo(-8, 11);
    } else {
      g.moveTo(12, 0);
      g.lineTo(-2, -5);
      g.lineTo(-10, -12);
      g.lineTo(-6, 0);
      g.lineTo(-10, 12);
      g.lineTo(-2, 5);
    }
    g.closePath();
    g.fill();
    g.fillStyle = flash > 0 ? '#fff' : body[0]!;
    g.beginPath();
    g.moveTo(kind === 'me' ? 14 : 12, 0);
    g.lineTo(-5, -5);
    g.lineTo(-3, 0);
    g.lineTo(-5, 5);
    g.closePath();
    g.fill();
    g.fillStyle = body[2]!;
    g.beginPath();
    g.ellipse(3, 0, 3.5, 2, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  // ---------- scenes ----------

  const header = (g: CanvasRenderingContext2D) => {
    const sys = SYSTEMS[s.at]!;
    stars(g, time * 6, 0, sys.hue);
    planet(g, 268, 70, 58, sys.hue, sys.econ === 'resort' || sys.econ === 'frontier');
    // The station turns slowly in front of the planet.
    g.save();
    g.translate(200, 96);
    g.rotate(rm() ? 0 : time * 0.15);
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 18, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 4; k++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = '#475569';
      g.fillRect(-2, -18, 4, 18);
      g.fillStyle = '#fde68a';
      g.fillRect(-1, -20, 2, 2);
    }
    g.fillStyle = '#cbd5e1';
    g.beginPath();
    g.arc(0, 0, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
    text(g, sys.name, 14, 30, '800 22px system-ui, sans-serif', '#f8fafc');
    text(g, `${S.econ[sys.econ]} · ${'●'.repeat(sys.danger)}${'○'.repeat(3 - sys.danger)}`, 14, 54, '600 12px system-ui, sans-serif', '#94a3b8');
    text(g, S.day(s.day, DEADLINE), 14, 74, '700 12px system-ui, sans-serif', s.day > DEADLINE - 20 ? '#fca5a5' : '#cbd5e1');
    g.fillStyle = 'rgba(8,12,28,0.82)';
    roundRectPath(g, 8, 132, W - 16, 38, 10);
    g.fill();
    text(g, money(s.credits), 18, 151, '800 14px system-ui, sans-serif', '#fde047');
    text(g, S.debt(money(s.debt)), 112, 151, '700 11.5px system-ui, sans-serif', '#fca5a5');
    // Fuel pips and hull bar.
    for (let k = 0; k < tankSize; k++) {
      g.fillStyle = k < s.fuel ? '#38bdf8' : 'rgba(148,163,184,0.25)';
      g.fillRect(232 + k * 9, 140, 6, 9);
    }
    g.fillStyle = 'rgba(148,163,184,0.25)';
    g.fillRect(232, 154, 52, 5);
    g.fillStyle = s.hullDmg > maxHull(s) * 0.5 ? '#f87171' : '#4ade80';
    g.fillRect(232, 154, 52 * (1 - s.hullDmg / maxHull(s)), 5);
    text(g, S.hold(used(s), holdSize(s)), W - 16, 151, '600 10.5px system-ui, sans-serif', '#cbd5e1', 'right');
  };

  const market = (g: CanvasRenderingContext2D) => {
    GOODS.forEach((gd, n) => {
      const y = 180 + n * 64;
      g.fillStyle = 'rgba(15,23,42,0.75)';
      roundRectPath(g, 8, y, W - 16, 58, 10);
      g.fill();
      const p = price(s, s.at, gd);
      const base = [20, 34, 62, 95, 130, 210][n]!;
      text(g, S.goods[gd], 18, y + 17, '800 14px system-ui, sans-serif', '#f1f5f9');
      text(g, `◆ ${p}`, 18, y + 38, '700 13px system-ui, sans-serif', p < base * 0.85 ? '#4ade80' : p > base * 1.15 ? '#fca5a5' : '#e2e8f0');
      if (s.cargo[gd]) {
        const gain = sellPrice(s, s.at, gd) - s.paid[gd];
        text(g, `×${s.cargo[gd]}`, 98, y + 17, '800 13px system-ui, sans-serif', '#7dd3fc');
        text(g, `${gain >= 0 ? '+' : ''}${gain}`, 98, y + 38, '700 11px system-ui, sans-serif', gain >= 0 ? '#4ade80' : '#f87171');
      }
      const can = s.credits >= p && used(s) < holdSize(s);
      btn(g, 140, y + 9, 50, 40, S.sell, () => sell(s, gd, 1) && (tick(), after()), s.cargo[gd] > 0, '#f87171');
      btn(g, 194, y + 9, 50, 40, S.all, () => sell(s, gd, 999) && (beep(snd(), 1200, 60, 'triangle'), after()), s.cargo[gd] > 0, '#f87171');
      btn(g, 248, y + 9, 50, 40, S.buy, () => buy(s, gd, 1) && (tick(), after()), can);
      btn(g, 302, y + 9, 50, 40, S.max, () => buy(s, gd, 999) && (beep(snd(), 700, 60, 'triangle'), after()), can);
    });
  };

  const jobs = (g: CanvasRenderingContext2D) => {
    text(g, S.offers, 14, 190, '800 14px system-ui, sans-serif', '#f1f5f9');
    s.offers.forEach((o, n) => {
      const y = 204 + n * 74;
      g.fillStyle = 'rgba(15,23,42,0.75)';
      roundRectPath(g, 8, y, W - 16, 66, 10);
      g.fill();
      g.fillStyle = o.kind === 'bounty' ? '#f87171' : '#fbbf24';
      g.fillRect(8, y + 8, 4, 50);
      text(g, o.kind === 'bounty' ? S.bounty(SYSTEMS[o.to]!.name) : S.parcel(SYSTEMS[o.to]!.name), 20, y + 22, '700 13px system-ui, sans-serif', '#f1f5f9', 'left', 250);
      text(g, S.terms(o.reward, o.due), 20, y + 45, '600 12px system-ui, sans-serif', '#fde68a');
      btn(g, 282, y + 13, 66, 40, S.take, () => {
        if (accept(s, o.id)) {
          beep(snd(), 880, 90, 'triangle');
          after();
        } else say(S.full);
      }, s.jobs.length < 3);
    });
    text(g, S.active, 14, 438, '800 14px system-ui, sans-serif', '#f1f5f9');
    if (!s.jobs.length) text(g, S.none, 14, 464, '600 12px system-ui, sans-serif', '#64748b');
    s.jobs.forEach((j, n) => {
      const y = 456 + n * 36;
      g.fillStyle = j.kind === 'bounty' ? '#f87171' : '#fbbf24';
      g.fillRect(14, y, 4, 26);
      text(g, j.kind === 'bounty' ? S.bounty(SYSTEMS[j.to]!.name) : S.parcel(SYSTEMS[j.to]!.name), 26, y + 7, '700 12px system-ui, sans-serif', '#e2e8f0', 'left', 320);
      text(g, S.terms(j.reward, j.due), 26, y + 21, '600 11px system-ui, sans-serif', j.due - s.day < 4 ? '#fca5a5' : '#94a3b8');
    });
  };

  const shipyard = (g: CanvasRenderingContext2D) => {
    const fuelCost = (tankSize - s.fuel) * FUEL_PRICE;
    btn(g, 8, 180, 168, 44, S.refuel(fuelCost), () => refuel(s) && (beep(snd(), 600, 120, 'sine'), after()), s.fuel < tankSize && s.credits >= FUEL_PRICE, '#38bdf8');
    btn(g, 184, 180, 168, 44, S.repair(repairCost(s)), () => repair(s) && (beep(snd(), 700, 120, 'triangle'), after()), s.hullDmg > 0 && s.credits >= repairCost(s), '#4ade80');
    PARTS.forEach((p, n) => {
      const y = 234 + n * 52;
      g.fillStyle = 'rgba(15,23,42,0.75)';
      roundRectPath(g, 8, y, W - 16, 46, 10);
      g.fill();
      text(g, S.parts[p][0], 18, y + 15, '800 13px system-ui, sans-serif', '#f1f5f9');
      text(g, S.parts[p][1], 18, y + 32, '600 11px system-ui, sans-serif', '#94a3b8', 'left', 150);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = k < s.parts[p] ? '#2dd4bf' : 'rgba(148,163,184,0.25)';
        g.fillRect(176 + k * 12, y + 19, 9, 9);
      }
      const c = partCost(s, p);
      btn(g, 222, y + 6, 126, 34, Number.isFinite(c) ? money(c) : S.maxed, () => upgrade(s, p) && (beep(snd(), 988, 160, 'triangle'), after()), Number.isFinite(c) && s.credits >= c, '#a78bfa');
    });
    text(g, S.loan, 14, 506, '600 11.5px system-ui, sans-serif', '#fca5a5', 'left', W - 28);
    btn(g, 8, 520, 168, 44, S.pay(1000), () => pay(s, 1000) && (beep(snd(), 1046, 120, 'triangle'), after()), s.credits >= 1 && s.debt > 0, '#fbbf24');
    btn(g, 184, 520, 168, 44, S.payAll, () => pay(s, s.debt) && (beep(snd(), 1046, 200, 'triangle'), after()), s.credits >= s.debt && s.debt > 0, '#fbbf24');
  };

  const tabs = (g: CanvasRenderingContext2D) => {
    S.tabs.forEach((label, n) => {
      const x = 6 + n * 88;
      const sel = n === tab && scene === 'dock';
      btn(g, x, TAB_Y, 84, 54, label, () => {
        if (n === 3) {
          scene = 'map';
          pick = -1;
        } else tab = n;
        focus = 0;
      }, true, sel ? '#fde047' : n === 3 ? '#38bdf8' : '#64748b');
      if (sel) {
        g.fillStyle = '#fde047';
        g.fillRect(x + 20, TAB_Y + 48, 44, 3);
      }
    });
  };

  const mapScene = (g: CanvasRenderingContext2D) => {
    stars(g, time * 3, time, 250);
    const X = (i: number) => SYSTEMS[i]!.x + 20;
    const Y = (i: number) => SYSTEMS[i]!.y + 70;
    text(g, S.map, W / 2, 36, '800 16px system-ui, sans-serif', '#f1f5f9', 'center');
    g.lineWidth = 2;
    SYSTEMS.forEach((sys, i) => sys.links.forEach((j) => {
      if (j < i) return;
      const near = (i === s.at || j === s.at);
      g.strokeStyle = near ? 'rgba(125,211,252,0.6)' : 'rgba(148,163,184,0.2)';
      g.setLineDash(near ? [] : [4, 6]);
      g.beginPath();
      g.moveTo(X(i), Y(i));
      g.lineTo(X(j), Y(j));
      g.stroke();
    }));
    g.setLineDash([]);
    SYSTEMS.forEach((sys, i) => {
      const x = X(i);
      const y = Y(i);
      planet(g, x, y, i === s.at ? 15 : 11, sys.hue, false);
      if (i === s.at) {
        g.strokeStyle = '#fde047';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 22 + (rm() ? 0 : Math.sin(time * 4) * 2), 0, Math.PI * 2);
        g.stroke();
      }
      if (i === pick) {
        g.strokeStyle = '#2dd4bf';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(x, y, 20, 0, Math.PI * 2);
        g.stroke();
      }
      text(g, sys.name, x, y + 26, '700 11.5px system-ui, sans-serif', '#e2e8f0', 'center');
      const job = s.jobs.filter((j) => j.to === i);
      job.forEach((j, k) => {
        g.fillStyle = j.kind === 'bounty' ? '#f87171' : '#fbbf24';
        g.fillRect(x + 14 + k * 8, y - 18, 6, 6);
      });
      if (SYSTEMS[s.at]!.links.includes(i)) btns.push({ x: x - 26, y: y - 26, w: 52, h: 60, act: () => (pick = i), on: true });
    });
    if (pick >= 0) {
      const sys = SYSTEMS[pick]!;
      g.fillStyle = 'rgba(8,12,28,0.88)';
      roundRectPath(g, 8, 488, W - 16, 82, 12);
      g.fill();
      text(g, S.jumpInfo(JUMP_DAYS, sys.danger), 20, 508, '600 12px system-ui, sans-serif', '#cbd5e1', 'left', 330);
      text(g, S.econ[sys.econ]!, 20, 526, '600 11px system-ui, sans-serif', '#94a3b8');
      btn(g, 150, 516, 198, 44, S.jump(sys.name), () => doJump(pick), s.fuel > 0, '#2dd4bf');
    }
    btn(g, 8, TAB_Y, W - 16, 54, S.back, () => {
      scene = 'dock';
      focus = 0;
    }, true, '#64748b');
  };

  const warpScene = (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#02030a';
    g.fillRect(0, 0, W, H);
    const k = Math.min(1, warpT / 1.3);
    g.strokeStyle = '#bae6fd';
    for (let n = 0; n < 140; n++) {
      const a = hash(n, 1) * Math.PI * 2;
      const r0 = (hash(n, 2) * 300 + warpT * 600 * (0.5 + hash(n, 3))) % 420;
      const len = 10 + k * 80;
      g.globalAlpha = 0.3 + 0.7 * hash(n, 4);
      g.lineWidth = 1 + hash(n, 5);
      g.beginPath();
      g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0);
      g.lineTo(W / 2 + Math.cos(a) * (r0 + len), H / 2 + Math.sin(a) * (r0 + len));
      g.stroke();
    }
    g.globalAlpha = 1;
    const fl = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 200);
    fl.addColorStop(0, `rgba(186,230,253,${0.5 * k})`);
    fl.addColorStop(1, 'rgba(186,230,253,0)');
    g.fillStyle = fl;
    g.fillRect(0, 0, W, H);
  };

  const fightScene = (g: CanvasRenderingContext2D) => {
    const f = fight;
    if (!f) return;
    const me = f.me;
    let cx = me.x;
    let cy = me.y;
    if (shake > 0 && !rm()) {
      cx += (Math.random() - 0.5) * 12 * shake;
      cy += (Math.random() - 0.5) * 12 * shake;
    }
    stars(g, cx, cy, SYSTEMS[s.at]!.hue);
    const ox = W / 2 - cx;
    const oy = H / 2 - cy;
    planet(g, 280 - cx * 0.05, 140 - cy * 0.05, 70, SYSTEMS[s.at]!.hue, true);
    // Arena edge.
    g.strokeStyle = 'rgba(248,113,113,0.25)';
    g.setLineDash([6, 10]);
    g.lineWidth = 2;
    g.beginPath();
    g.arc(ox, oy, 500, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.globalCompositeOperation = 'lighter';
    for (const b of f.bolts) {
      g.strokeStyle = b.mine ? '#67e8f9' : '#fb7185';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(b.x + ox, b.y + oy);
      g.lineTo(b.x + ox - b.vx * 0.03, b.y + oy - b.vy * 0.03);
      g.stroke();
    }
    for (const p of parts) {
      g.globalAlpha = 1 - p.life / p.max;
      g.fillStyle = p.col;
      g.fillRect(p.x + ox - 1.5, p.y + oy - 1.5, 3, 3);
    }
    g.globalAlpha = 1;
    for (const r of rings) {
      const rr = (r.big ? 90 : 55) * Math.sqrt(r.t / 0.7);
      const gr = g.createRadialGradient(r.x + ox, r.y + oy, 0, r.x + ox, r.y + oy, rr);
      gr.addColorStop(0, `rgba(253,230,138,${0.8 * (1 - r.t / 0.7)})`);
      gr.addColorStop(1, 'rgba(251,146,60,0)');
      g.fillStyle = gr;
      g.fillRect(r.x + ox - rr, r.y + oy - rr, rr * 2, rr * 2);
    }
    g.globalCompositeOperation = 'source-over';
    for (const p of f.foes) {
      const x = p.x + ox;
      const y = p.y + oy;
      ship(g, x, y, p.a, p.ace ? 'ace' : 'pirate', 0.7, p.flash);
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(x - 15, y - 24, 30, 3);
      g.fillStyle = p.ace ? '#fbbf24' : '#f87171';
      g.fillRect(x - 15, y - 24, (30 * p.hp) / p.maxHp, 3);
      if (x < 0 || x > W || y < 0 || y > H) {
        const a = Math.atan2(y - H / 2, x - W / 2);
        const ex = W / 2 + Math.cos(a) * 160;
        const ey = H / 2 + Math.sin(a) * 280;
        g.save();
        g.translate(ex, ey);
        g.rotate(a);
        g.fillStyle = p.ace ? '#fbbf24' : '#f87171';
        g.beginPath();
        g.moveTo(9, 0);
        g.lineTo(-6, -6);
        g.lineTo(-6, 6);
        g.fill();
        g.restore();
      }
    }
    const gas = stick ? 1 : held.has('up') ? 1 : 0.2;
    ship(g, W / 2 + (me.x - cx), H / 2 + (me.y - cy), me.a, 'me', gas, me.flash);
    if (f.shield > 1) {
      g.strokeStyle = `rgba(125,211,252,${0.15 + (me.flash > 0 ? 0.6 : 0) + 0.25 * (f.shield / f.maxShield)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(W / 2 + (me.x - cx), H / 2 + (me.y - cy), 20, 0, Math.PI * 2);
      g.stroke();
    }
    // HUD.
    const bar = (y: number, v: number, col: string, label: string) => {
      g.fillStyle = 'rgba(0,0,0,0.55)';
      roundRectPath(g, 12, y, 150, 10, 5);
      g.fill();
      g.fillStyle = col;
      roundRectPath(g, 12, y, Math.max(6, 150 * v), 10, 5);
      g.fill();
      text(g, label, 168, y + 5.5, '700 10px system-ui, sans-serif', '#cbd5e1');
    };
    bar(14, me.hp / me.maxHp, '#4ade80', S.hull);
    bar(30, f.shield / f.maxShield, '#38bdf8', S.parts.shield[0]);
    if (f.charge < 1) {
      bar(46, f.charge, '#a78bfa', S.charging);
    } else btn(g, W - 132, H - 76, 120, 56, S.flee, () => flee(f), true, '#a78bfa');
    if (f.t < 4) text(g, S.steer, W / 2, H - 30, '600 12.5px system-ui, sans-serif', 'rgba(226,232,240,0.75)', 'center');
    if (stick) {
      g.strokeStyle = 'rgba(255,255,255,0.18)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(stick.ax, stick.ay, 40, 0, Math.PI * 2);
      g.stroke();
      const dx = stick.x - stick.ax;
      const dy = stick.y - stick.ay;
      const d = Math.min(40, Math.hypot(dx, dy));
      const a = Math.atan2(dy, dx);
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.beginPath();
      g.arc(stick.ax + Math.cos(a) * d, stick.ay + Math.sin(a) * d, 15, 0, Math.PI * 2);
      g.fill();
    }
  };

  const reportScene = (g: CanvasRenderingContext2D) => {
    header(g);
    g.fillStyle = 'rgba(3,6,20,0.7)';
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(15,23,42,0.95)';
    roundRectPath(g, 24, 220, W - 48, 70 + report.length * 30, 16);
    g.fill();
    g.strokeStyle = '#2dd4bf66';
    g.stroke();
    text(g, S.arrived(SYSTEMS[s.at]!.name), W / 2, 248, '800 17px system-ui, sans-serif', '#f1f5f9', 'center');
    report.forEach((r, n) => text(g, r, W / 2, 284 + n * 30, '700 14px system-ui, sans-serif', '#fde68a', 'center', W - 70));
    btn(g, 60, 300 + report.length * 30 + 20, W - 120, 48, S.tapOn, () => {
      scene = 'dock';
      report = [];
    });
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    btns = [];
    if (scene === 'dock') {
      header(g);
      [market, jobs, shipyard][tab]!(g);
      tabs(g);
    } else if (scene === 'map') mapScene(g);
    else if (scene === 'warp') warpScene(g);
    else if (scene === 'fight') fightScene(g);
    else reportScene(g);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.font = '800 15px system-ui, sans-serif';
      const w = Math.min(W - 20, g.measureText(toast.text).width + 28);
      g.fillStyle = 'rgba(8,12,28,0.9)';
      roundRectPath(g, W / 2 - w / 2, scene === 'fight' ? 70 : 102, w, 30, 15);
      g.fill();
      text(g, toast.text, W / 2, scene === 'fight' ? 85.5 : 117.5, '800 14px system-ui, sans-serif', '#fde68a', 'center', W - 30);
      g.globalAlpha = 1;
    }
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = restored ? null : readJSON<CourierState | null>(SAVE, null);
    restored = true;
    if (saved && saved.phase === 'dock' && saved.cargo && saved.parts) {
      s = saved;
      say(S.arrived(SYSTEMS[s.at]!.name), 2.5);
    } else {
      s = createCourier(Date.now());
      writeJSON(SAVE, null);
    }
    scene = 'dock';
    tab = 0;
    fight = null;
    report = [];
    parts = [];
    rings = [];
    endT = -1;
    ended = false;
    held.clear();
    stick = null;
    report_();
    render();
  };
  reset();
  if (import.meta.env.DEV) (window as unknown as { __courier?: () => [CourierState, Fight | null] }).__courier = () => [s, fight];

  const press = (x: number, y: number) => {
    for (let i = btns.length - 1; i >= 0; i--) {
      const b = btns[i]!;
      if (b.on && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        b.act();
        return true;
      }
    }
    return false;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      stick = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || endT >= 0) return;
      if (scene === 'fight') {
        if (a.type === 'direction') {
          if (a.pressed) held.add(a.dir);
          else held.delete(a.dir);
        } else if (a.type === 'primary' && fight) flee(fight);
        else if (a.type === 'pointer') {
          if (a.phase === 'down') {
            if (!press(a.x, a.y)) stick = { ax: a.x, ay: a.y, x: a.x, y: a.y };
          } else if (a.phase === 'move' && stick) {
            stick.x = a.x;
            stick.y = a.y;
          } else if (a.phase === 'up') stick = null;
        }
        return;
      }
      if (a.type === 'pointer' && a.phase === 'up') {
        keyboard = false;
        press(a.x, a.y);
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const n = btns.length || 1;
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        keyboard = true;
        const b = btns[focus];
        if (b?.on) b.act();
      } else if (a.type === 'digit' && a.value >= 1 && a.value <= 4 && scene === 'dock') {
        if (a.value === 4) scene = 'map';
        else tab = a.value - 1;
        focus = 0;
      }
    },
    dispose: () => {
      loop.stop();
      if (s.phase === 'dock') save();
    },
  };
}
