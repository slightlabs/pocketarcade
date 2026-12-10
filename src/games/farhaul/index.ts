import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  accept,
  avgCost,
  buy,
  create,
  DAYS,
  daysFor,
  fuelFor,
  FUEL_PRICE,
  GOODS,
  jump,
  N_SYS,
  netWorth,
  price,
  rankOf,
  refuel,
  repair,
  repairCost,
  resolve,
  score,
  sell,
  sellPrice,
  stranded,
  tow,
  UP_MAX,
  upCost,
  upgrade,
  used,
  wait,
  type ArriveEv,
  type Choice,
  type JumpResult,
  type State,
  type Up,
} from './logic';

export const W = 360;
export const H = 640;
const MX = 10;
const MY = 52;
const TAB_Y = 598;
const ICONS = ['🌾', '💧', '⛏', '🔩', '💊', '💾', '💎', '🏺'];
type Mode = 'map' | 'market' | 'contracts' | 'yard';

export default function createFarhaul(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `farhaul:save:${diff()}`;
  let st: State = create(Date.now() | 0, diff());
  let mode: Mode = 'market';
  let sel = -1;
  let qtyMode = 1; // 0 ×1, 1 ×5, 2 max
  let travel: { from: number; to: number; t: number; res: JumpResult } | null = null;
  let outcome: string[] | null = null;
  let toasts: { text: string; col: string; life: number }[] = [];
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  const bgStars = Array.from({ length: 110 }, (_, i) => ({ x: (i * 127.1) % W, y: (i * 71.7) % H, r: (i % 4) * 0.35 + 0.4, tw: i }));
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(key(), st);
  };
  const status = () => {
    ctx.onScore(score(st));
    const s = S.status(Math.min(st.day, DAYS), netWorth(st));
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const toast = (text: string, col = '#e2e8f0') => toasts.push({ text, col, life: 0 });
  const arrived = (ev: ArriveEv[]) => {
    for (const e of ev) {
      if (e.t === 'deliver') {
        toast(S.delivered(e.pay), '#86efac');
        beep(snd(), 1046, 160, 'triangle', 0.05);
      } else toast(S.late(S.goods[e.good]!), '#fca5a5');
    }
    mode = 'market';
    focus = 0;
    save();
  };
  const startJump = (to: number) => {
    const from = st.at;
    const res = jump(st, to);
    if (!res.ok) {
      beep(snd(), 150, 80, 'square', 0.03);
      return;
    }
    travel = { from, to, t: 0, res };
    sel = -1;
    beep(snd(), 120, 500, 'sawtooth', 0.04);
    beep(snd(), 240, 400, 'sine', 0.03);
  };
  const choose = (ch: Choice) => {
    const enc = st.enc;
    if (!enc) return;
    const { out, ev } = resolve(st, ch);
    const lines: string[] = [];
    if (enc.kind === 'salvage') {
      if (out.gained) lines.push(`+${out.gained} ${S.goods[enc.good]}`);
    } else if (ch === 'pay') lines.push(S.paid(out.lost));
    else if (out.win) lines.push(out.gained ? S.bounty(out.gained) : S.won);
    else {
      if (out.cargoLost) lines.push(S.beaten(out.cargoLost));
      if (out.lost) lines.push(S.paid(out.lost));
    }
    if (out.hull) lines.push(S.hull(out.hull));
    outcome = lines.length ? lines : null;
    if (!out.win) haptic(ctx.settings.vibration, [60, 40, 60]);
    beep(snd(), out.win ? 880 : 160, 220, out.win ? 'triangle' : 'sawtooth', 0.05);
    arrived(ev);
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
    roundRectPath(c, x, y, w, h, 8);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.1)';
    roundRectPath(c, x, y, w, h / 2, 8);
    c.fill();
    if (kb && hits.length === focus) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2.5;
      roundRectPath(c, x, y, w, h, 8);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 12px system-ui, sans-serif', '#fff', 'center', w - 6);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };
  const planet = (c: CanvasRenderingContext2D, x: number, y: number, r: number, hue: number, ring: boolean) => {
    const glow = c.createRadialGradient(x, y, r * 0.8, x, y, r * 2.2);
    glow.addColorStop(0, `hsla(${hue},80%,65%,0.35)`);
    glow.addColorStop(1, `hsla(${hue},80%,65%,0)`);
    c.fillStyle = glow;
    c.beginPath();
    c.arc(x, y, r * 2.2, 0, Math.PI * 2);
    c.fill();
    if (ring) {
      c.strokeStyle = `hsla(${hue + 40},60%,80%,0.5)`;
      c.lineWidth = Math.max(1.5, r * 0.18);
      c.beginPath();
      c.ellipse(x, y, r * 1.8, r * 0.5, -0.4, Math.PI, Math.PI * 2);
      c.stroke();
    }
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, `hsl(${hue},65%,72%)`);
    g.addColorStop(1, `hsl(${hue},55%,25%)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    if (ring) {
      c.strokeStyle = `hsla(${hue + 40},60%,85%,0.75)`;
      c.beginPath();
      c.ellipse(x, y, r * 1.8, r * 0.5, -0.4, 0, Math.PI);
      c.stroke();
    }
  };
  const ship = (c: CanvasRenderingContext2D, x: number, y: number, a: number, s = 1, flame = true) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    if (flame) {
      c.fillStyle = Math.random() < 0.5 || rm() ? '#38bdf8' : '#a5f3fc';
      c.beginPath();
      c.moveTo(-7, -3);
      c.lineTo(-15 - Math.random() * 5, 0);
      c.lineTo(-7, 3);
      c.fill();
    }
    c.fillStyle = '#cbd5e1';
    c.beginPath();
    c.moveTo(11, 0);
    c.lineTo(-7, -7);
    c.lineTo(-4, 0);
    c.lineTo(-7, 7);
    c.closePath();
    c.fill();
    c.fillStyle = '#f59e0b';
    c.fillRect(-5, -2, 8, 4);
    c.restore();
  };

  const backdrop = (c: CanvasRenderingContext2D) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#030712');
    g.addColorStop(1, '#111827');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    for (const [x, y, r, col] of [
      [90, 200, 170, '#7c3aed'],
      [280, 380, 200, '#0e7490'],
    ] as [number, number, number, string][]) {
      const n = c.createRadialGradient(x, y, 0, x, y, r);
      n.addColorStop(0, col + '30');
      n.addColorStop(1, col + '00');
      c.fillStyle = n;
      c.fillRect(0, 0, W, H);
    }
    for (const s of bgStars) {
      c.globalAlpha = rm() ? 0.6 : 0.4 + 0.4 * Math.sin(time * 1.3 + s.tw);
      c.fillStyle = '#fff';
      c.fillRect(s.x, s.y, s.r * 2, s.r * 2);
    }
    c.globalAlpha = 1;
  };

  const hud = (c: CanvasRenderingContext2D) => {
    c.fillStyle = 'rgba(3,7,18,0.8)';
    c.fillRect(0, 0, W, 46);
    text(c, S.day(Math.min(st.day, DAYS), DAYS), 10, 13, '800 11px system-ui, sans-serif', '#93c5fd');
    text(c, S.credits(st.credits), 10, 32, '900 15px system-ui, sans-serif', '#fde047');
    text(c, S.hold(used(st), st.ship.cargo), W - 10, 13, '700 10px system-ui, sans-serif', '#cbd5e1', 'right');
    text(c, `${S.fuel(st.fuel, st.ship.fuelMax)} · 🛡${st.ship.hull}%`, W - 10, 31, '700 10px system-ui, sans-serif', st.fuel < 3 ? '#fca5a5' : '#cbd5e1', 'right');
    const d = Math.min(1, st.day / DAYS);
    c.fillStyle = 'rgba(255,255,255,0.1)';
    c.fillRect(0, 44, W, 2);
    c.fillStyle = '#38bdf8';
    c.fillRect(0, 44, W * d, 2);
  };

  const tabs = (c: CanvasRenderingContext2D) => {
    const list: [Mode, string][] = [
      ['map', S.map],
      ['market', S.market],
      ['contracts', S.contracts],
      ['yard', S.yard],
    ];
    const w = (W - 20 - 9) / 4;
    list.forEach(([m, label], i) =>
      button(c, 10 + i * (w + 3), TAB_Y, w, 34, label, mode === m ? '#1d4ed8' : '#1e293b', () => {
        mode = m;
        focus = 0;
        sel = -1;
      }, { font: '800 10px system-ui, sans-serif' }),
    );
  };

  const renderMap = (c: CanvasRenderingContext2D) => {
    const sx = (x: number) => MX + x;
    const sy = (y: number) => MY + y;
    // Lanes within fuel range.
    for (let i = 0; i < N_SYS; i++) {
      if (i === st.at) continue;
      const ok = fuelFor(st, st.at, i) <= st.fuel;
      c.strokeStyle = ok ? 'rgba(56,189,248,0.35)' : 'rgba(148,163,184,0.1)';
      c.setLineDash(ok ? [5, 5] : [2, 6]);
      c.lineWidth = i === sel ? 2 : 1;
      c.beginPath();
      c.moveTo(sx(st.systems[st.at]!.x), sy(st.systems[st.at]!.y));
      c.lineTo(sx(st.systems[i]!.x), sy(st.systems[i]!.y));
      c.stroke();
    }
    c.setLineDash([]);
    st.systems.forEach((s, i) => {
      const x = sx(s.x);
      const y = sy(s.y);
      planet(c, x, y, 9 + (s.econ === 5 ? 3 : 0), s.hue, s.ring);
      if (i === sel) {
        c.strokeStyle = '#fde047';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 20, 0, Math.PI * 2);
        c.stroke();
      }
      if (st.contracts.some((k) => k.to === i)) text(c, '📜', x + 12, y - 12, '11px system-ui, sans-serif', '#fff', 'center');
      text(c, S.sys[i]!, x, y + 22, `${i === st.at ? 900 : 700} 10px system-ui, sans-serif`, i === st.at ? '#fde047' : '#cbd5e1', 'center');
      hits.push({ x: x - 22, y: y - 22, w: 44, h: 50, on: () => (sel = i === sel ? -1 : i) });
    });
    if (!travel) {
      const at = st.systems[st.at]!;
      ship(c, sx(at.x) + 16, sy(at.y) - 14, -0.6 + Math.sin(time) * 0.1, 0.8, false);
    }
    // Info panel.
    const py = MY + 404;
    c.fillStyle = 'rgba(15,23,42,0.9)';
    roundRectPath(c, 10, py, W - 20, TAB_Y - py - 6, 12);
    c.fill();
    const i = sel >= 0 ? sel : st.at;
    const s = st.systems[i]!;
    planet(c, 34, py + 26, 12, s.hue, s.ring);
    text(c, S.sys[i]!, 56, py + 18, '900 15px Georgia, serif', '#f8fafc', 'left', 170);
    text(c, `${S.econ[s.econ]} · ${S.danger[s.danger > 0.3 ? 2 : s.danger > 0.12 ? 1 : 0]}${s.yard ? ' · 🛠' : ''}`, 56, py + 36, '700 10px system-ui, sans-serif', '#94a3b8', 'left', W - 80);
    const seen = st.seen[i];
    if (seen) {
      text(c, i === st.at ? S.here : S.seen(st.seenDay[i]!), 20, py + 56, '700 10px system-ui, sans-serif', '#cbd5e1');
      for (let g = 0; g < GOODS; g++) {
        const x = 20 + (g % 4) * 82;
        const y = py + 74 + Math.floor(g / 4) * 18;
        const here = price(st, st.at, g);
        const col = i === st.at ? '#e2e8f0' : seen[g]! > here * 1.15 ? '#86efac' : seen[g]! < here * 0.87 ? '#fca5a5' : '#e2e8f0';
        text(c, `${ICONS[g]} ${seen[g]}`, x, y, '700 11px system-ui, sans-serif', col, 'left', 78);
      }
    } else text(c, S.unseen, 20, py + 60, '700 10px system-ui, sans-serif', '#64748b');
    if (s.econ === 5) text(c, `⚠ ${S.relicWarn}`, 20, py + 112, '700 10px system-ui, sans-serif', '#fca5a5', 'left', W - 40);
    if (sel >= 0 && sel !== st.at) {
      const f = fuelFor(st, st.at, sel);
      const ok = f <= st.fuel;
      button(c, W - 170, py + 98, 150, 32, ok ? S.jump(daysFor(st, st.at, sel), f) : S.far, ok ? '#2563eb' : '#334155', () => startJump(sel), { off: !ok });
    } else if (stranded(st)) {
      button(c, W - 200, py + 98, 180, 32, S.tow, '#b45309', () => arrived(tow(st)));
    }
  };

  const renderMarket = (c: CanvasRenderingContext2D) => {
    const s = st.systems[st.at]!;
    planet(c, 40, 82, 18, s.hue, s.ring);
    text(c, S.sys[st.at]!, 70, 72, '900 17px Georgia, serif', '#f8fafc', 'left', 160);
    text(c, S.econ[s.econ]!, 70, 92, '700 10px system-ui, sans-serif', '#94a3b8');
    S.qty.forEach((q, i) => button(c, W - 150 + i * 47, 64, 44, 26, q, qtyMode === i ? '#1d4ed8' : '#1e293b', () => (qtyMode = i), { font: '800 11px system-ui, sans-serif' }));
    let y = 112;
    for (let g = 0; g < GOODS; g++) {
      const p = price(st, st.at, g);
      const sp = sellPrice(st, st.at, g);
      const h = st.hold[g]!;
      c.fillStyle = g % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)';
      roundRectPath(c, 10, y, W - 20, 44, 8);
      c.fill();
      text(c, ICONS[g]!, 26, y + 22, '16px system-ui, sans-serif', '#fff', 'center');
      text(c, S.goods[g]!, 44, y + 14, '800 12px system-ui, sans-serif', '#f1f5f9', 'left', 90);
      text(c, `⌬ ${p}`, 44, y + 31, '700 11px system-ui, sans-serif', '#fde047');
      if (h) {
        const avg = avgCost(st, g);
        text(c, `×${h}`, 150, y + 14, '800 12px system-ui, sans-serif', '#93c5fd', 'center');
        text(c, `@${avg}`, 150, y + 31, '700 10px system-ui, sans-serif', sp > avg ? '#86efac' : '#fca5a5', 'center');
      }
      const n = qtyMode === 0 ? 1 : qtyMode === 1 ? 5 : 999;
      button(c, W - 164, y + 7, 74, 30, S.buy, '#15803d', () => {
        const k = buy(st, g, n);
        if (k) {
          beep(snd(), 660, 50, 'triangle', 0.03);
          save();
        }
      }, { off: used(st) >= st.ship.cargo || st.credits < p });
      button(c, W - 86, y + 7, 74, 30, S.sell, '#b45309', () => {
        const k = sell(st, g, n);
        if (k) {
          beep(snd(), 990, 50, 'triangle', 0.03);
          save();
        }
      }, { off: !h });
      y += 48;
    }
    const fuelCost = (st.ship.fuelMax - st.fuel) * FUEL_PRICE;
    button(c, 10, y + 4, 110, 34, S.refuel(fuelCost), '#0e7490', () => {
      if (refuel(st)) save();
    }, { off: !fuelCost || st.credits < FUEL_PRICE, font: '800 10px system-ui, sans-serif' });
    const rc = repairCost(st);
    button(c, 125, y + 4, 110, 34, S.repair(rc), '#475569', () => {
      if (repair(st)) save();
    }, { off: !rc || st.credits < rc, font: '800 10px system-ui, sans-serif' });
    button(c, 240, y + 4, 110, 34, S.wait, '#334155', () => {
      wait(st);
      save();
    }, { font: '800 10px system-ui, sans-serif' });
  };

  const renderContracts = (c: CanvasRenderingContext2D) => {
    text(c, S.active, 14, 66, '900 14px Georgia, serif', '#e0f2fe');
    let y = 80;
    if (!st.contracts.length) {
      text(c, '—', 20, y + 14, '700 12px system-ui, sans-serif', '#64748b');
      y += 30;
    }
    for (const k of st.contracts) {
      c.fillStyle = 'rgba(37,99,235,0.18)';
      roundRectPath(c, 10, y, W - 20, 46, 8);
      c.fill();
      text(c, `${ICONS[k.good]} ${S.deliver(k.qty, S.goods[k.good]!, S.sys[k.to]!)}`, 20, y + 15, '800 12px system-ui, sans-serif', '#f1f5f9', 'left', W - 40);
      text(c, S.due(k.due, k.pay), 20, y + 33, '700 10px system-ui, sans-serif', k.due - st.day < 4 ? '#fca5a5' : '#94a3b8');
      y += 52;
    }
    y += 10;
    text(c, `${S.board} · ${S.sys[st.at]}`, 14, y, '900 14px Georgia, serif', '#e0f2fe');
    y += 14;
    st.offers.forEach((k, i) => {
      c.fillStyle = 'rgba(255,255,255,0.05)';
      roundRectPath(c, 10, y, W - 20, 52, 8);
      c.fill();
      text(c, `${ICONS[k.good]} ${S.deliver(k.qty, S.goods[k.good]!, S.sys[k.to]!)}`, 20, y + 17, '800 12px system-ui, sans-serif', '#f1f5f9', 'left', 220);
      text(c, `${S.due(k.due, k.pay)} · ${daysFor(st, st.at, k.to)}d`, 20, y + 36, '700 10px system-ui, sans-serif', '#94a3b8', 'left', 230);
      button(c, W - 92, y + 10, 76, 32, S.accept, '#1d4ed8', () => {
        if (accept(st, i)) {
          beep(snd(), 784, 80, 'triangle', 0.04);
          save();
        } else toast(S.full, '#fca5a5');
      }, { off: st.contracts.length >= 3 });
      y += 58;
    });
  };

  const renderYard = (c: CanvasRenderingContext2D) => {
    ship(c, W / 2, 110, -Math.PI / 2 + Math.sin(time) * 0.05, 3, true);
    if (!st.systems[st.at]!.yard) {
      text(c, S.noYard, W / 2, 200, '700 12px system-ui, sans-serif', '#94a3b8', 'center', W - 30);
      return;
    }
    let y = 170;
    for (const k of ['cargo', 'fuelMax', 'engine', 'guns', 'shield'] as Up[]) {
      const cur = st.ship[k];
      const max = cur >= UP_MAX[k];
      const cost = max ? 0 : upCost(k, cur);
      c.fillStyle = 'rgba(255,255,255,0.05)';
      roundRectPath(c, 10, y, W - 20, 62, 10);
      c.fill();
      text(c, `${S.ups[k]} · ${cur}`, 22, y + 20, '800 13px system-ui, sans-serif', '#f1f5f9', 'left', 200);
      text(c, S.upHint[k]!, 22, y + 41, '700 10px system-ui, sans-serif', '#94a3b8', 'left', 200);
      button(c, W - 120, y + 14, 100, 34, max ? S.max : `⌬ ${cost.toLocaleString('en')}`, '#7c3aed', () => {
        if (upgrade(st, k)) {
          beep(snd(), 988, 120, 'triangle', 0.05);
          save();
        }
      }, { off: max || st.credits < cost });
      y += 70;
    }
  };

  const renderTravel = (c: CanvasRenderingContext2D) => {
    if (!travel) return;
    const a = st.systems[travel.from]!;
    const b = st.systems[travel.to]!;
    const k = Math.min(1, travel.t / 1.4);
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    const x = MX + a.x + (b.x - a.x) * e;
    const y = MY + a.y + (b.y - a.y) * e;
    c.strokeStyle = 'rgba(56,189,248,0.7)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(MX + a.x, MY + a.y);
    c.lineTo(x, y);
    c.stroke();
    ship(c, x, y, Math.atan2(b.y - a.y, b.x - a.x), 1);
  };

  const renderEncounter = (c: CanvasRenderingContext2D) => {
    const e = st.enc!;
    hits = [];
    c.fillStyle = 'rgba(2,6,23,0.8)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#0f172a';
    roundRectPath(c, 20, 140, W - 40, 330, 16);
    c.fill();
    c.strokeStyle = e.kind === 'pirate' ? '#ef4444' : e.kind === 'patrol' ? '#3b82f6' : '#a3a3a3';
    c.lineWidth = 2;
    c.stroke();
    // Art.
    const cx = W / 2;
    if (e.kind === 'pirate') {
      c.fillStyle = '#7f1d1d';
      c.beginPath();
      c.moveTo(cx + 40, 210);
      c.lineTo(cx - 30, 180);
      c.lineTo(cx - 14, 210);
      c.lineTo(cx - 30, 240);
      c.closePath();
      c.fill();
      c.fillStyle = '#fca5a5';
      c.fillRect(cx - 4, 205, 18, 10);
      text(c, '☠', cx - 8, 210, '16px system-ui, sans-serif', '#fff', 'center');
    } else if (e.kind === 'salvage') {
      c.save();
      c.translate(cx, 210);
      c.rotate(0.5 + (rm() ? 0 : Math.sin(time * 0.5) * 0.1));
      c.fillStyle = '#52525b';
      c.fillRect(-36, -10, 50, 20);
      c.fillRect(20, -16, 10, 32);
      c.restore();
    } else {
      c.fillStyle = '#1e40af';
      c.beginPath();
      c.moveTo(cx + 46, 210);
      c.lineTo(cx - 40, 186);
      c.lineTo(cx - 40, 234);
      c.closePath();
      c.fill();
      c.fillStyle = Math.sin(time * 8) > 0 ? '#ef4444' : '#3b82f6';
      c.fillRect(cx - 10, 196, 8, 6);
    }
    const title = e.kind === 'pirate' ? S.pirate : e.kind === 'salvage' ? S.salvage : S.patrol;
    const sub = e.kind === 'pirate' ? S.pirateSub(e.demand) : e.kind === 'salvage' ? S.salvageSub(e.qty, S.goods[e.good]!) : S.patrolSub(e.demand);
    text(c, title, cx, 274, '900 22px Georgia, serif', '#f8fafc', 'center');
    text(c, sub, cx, 302, '700 12px system-ui, sans-serif', '#cbd5e1', 'center', W - 60);
    const opts: [Choice, string, string][] =
      e.kind === 'pirate'
        ? [
            ['pay', S.pay, '#475569'],
            ['fight', `${S.fight} 🔫${st.ship.guns}`, '#b91c1c'],
            ['flee', `${S.flee} 🚀${st.ship.engine}`, '#0e7490'],
          ]
        : e.kind === 'salvage'
          ? [
              ['take', S.take, '#15803d'],
              ['leave', S.leave, '#475569'],
            ]
          : [
              ['pay', S.pay, '#475569'],
              ['flee', `${S.flee} 🚀${st.ship.engine}`, '#0e7490'],
            ];
    opts.forEach(([ch, label, col], i) => button(c, 40, 330 + i * 44, W - 80, 38, label, col, () => choose(ch)));
  };

  const renderEnd = (c: CanvasRenderingContext2D) => {
    hits = [];
    c.fillStyle = 'rgba(2,6,23,0.85)';
    c.fillRect(0, 0, W, H);
    const w = netWorth(st);
    text(c, S.retire, W / 2, 190, '900 28px Georgia, serif', '#fde68a', 'center');
    text(c, S.ranks[rankOf(w)]!, W / 2, 236, '900 22px Georgia, serif', '#e0f2fe', 'center');
    text(c, S.worth(w), W / 2, 274, '800 15px system-ui, sans-serif', '#fde047', 'center');
    ship(c, W / 2, 330, -Math.PI / 2, 2.4);
    button(c, 80, 400, W - 160, 48, S.finish, '#16a34a', finish);
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    backdrop(c);
    if (travel || mode === 'map') {
      renderMap(c);
      if (travel) {
        hits = [];
        renderTravel(c);
      }
    } else if (mode === 'market') renderMarket(c);
    else if (mode === 'contracts') renderContracts(c);
    else renderYard(c);
    hud(c);
    if (!travel) tabs(c);
    toasts.forEach((t, i) => {
      c.globalAlpha = Math.max(0, Math.min(1, 3 - t.life));
      c.fillStyle = 'rgba(15,23,42,0.9)';
      roundRectPath(c, 30, 54 + i * 34, W - 60, 28, 8);
      c.fill();
      text(c, t.text, W / 2, 68 + i * 34, '800 12px system-ui, sans-serif', t.col, 'center', W - 70);
      c.globalAlpha = 1;
    });
    if (st.enc && !travel) renderEncounter(c);
    else if (outcome && !travel) {
      c.fillStyle = 'rgba(15,23,42,0.94)';
      roundRectPath(c, 40, 270, W - 80, 30 + outcome.length * 24, 14);
      c.fill();
      c.strokeStyle = '#475569';
      c.lineWidth = 1.5;
      c.stroke();
      outcome.forEach((o, i) => text(c, o, W / 2, 297 + i * 24, '900 15px system-ui, sans-serif', '#fff', 'center', W - 100));
    }
    if (st.done && !st.enc && !travel) renderEnd(c);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    const w = netWorth(st);
    ctx.onShareText?.(S.share(w, S.ranks[rankOf(w)]!));
    loop.stop();
    render();
    ctx.onGameOver(score(st));
  };

  let outcomeT = 0;
  const update = (dt: number) => {
    time += dt;
    if (travel) {
      travel.t += dt * (rm() ? 4 : 1);
      if (travel.t >= 1.4) {
        const res = travel.res;
        travel = null;
        if (res.ok && !res.enc) arrived(res.ev);
        else if (res.ok && res.enc) beep(snd(), res.enc.kind === 'pirate' ? 220 : 500, 300, 'square', 0.05);
      }
    }
    if (outcome) {
      outcomeT += dt;
      if (outcomeT > 2.4) {
        outcome = null;
        outcomeT = 0;
      }
    }
    for (const t of toasts) t.life += dt;
    toasts = toasts.filter((t) => t.life < 3);
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<State | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.systems) && saved.systems.length === N_SYS && Array.isArray(saved.impact) && !saved.done) st = saved;
    else {
      st = create(Date.now() | 0, diff());
      writeJSON(k, null);
    }
    mode = st.enc ? 'map' : 'market';
    travel = null;
    outcome = null;
    toasts = [];
    sel = -1;
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __haul: () => st });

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
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase !== 'down') return;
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
