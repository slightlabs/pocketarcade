import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  castleCost,
  DEFS,
  GOLD_CAP,
  incomeCost,
  KINDS,
  LANE,
  LANES,
  LEVELS,
  newBattle,
  newCareer,
  score,
  settle,
  spawn,
  step,
  think,
  UP_MAX,
  upCost,
  upgradeCastle,
  upgradeIncome,
  upgradeUnit,
  volley,
  VOLLEY_CD,
  type Battle,
  type Career,
  type Kind,
  type Unit,
} from './logic';

export const W = 360;
export const H = 640;
const LX = [66, 180, 294];
const TOP = 122;
const BOT = 506;
const py = (p: number) => BOT - (p / LANE) * (BOT - TOP);
const pOf = (y: number) => Math.max(0, Math.min(LANE, ((BOT - y) / (BOT - TOP)) * LANE));
const REGION = [
  { grass: ['#4d7c0f', '#365314'], lane: '#a16207', sky: '#86efac' },
  { grass: ['#57534e', '#292524'], lane: '#78350f', sky: '#fca5a5' },
  { grass: ['#e2e8f0', '#94a3b8'], lane: '#64748b', sky: '#bae6fd' },
  { grass: ['#334155', '#0f172a'], lane: '#475569', sky: '#a78bfa' },
];
const SIDE_COL = ['#2563eb', '#dc2626'];
const ICON: Record<Kind, string> = { foot: '⚔', archer: '🏹', spear: '🔱', knight: '🐎', mage: '✨', cleric: '✚', ram: '🪵' };
// Campaign path nodes (x, y) on the map.
const NODES = Array.from({ length: LEVELS }, (_, i) => {
  const row = Math.floor(i / 4);
  const col = i % 4;
  const x = 50 + (row % 2 ? 3 - col : col) * 87;
  return { x, y: 500 - row * 72 };
});

type Screen = 'map' | 'armory' | 'battle';

export default function createStormhold(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `stormhold:career:${diff()}`;
  let c: Career = newCareer(Date.now() | 0, diff());
  let b: Battle | null = null;
  let screen: Screen = 'map';
  let sel: Kind | 'volley' | null = null;
  let kLane = 1;
  let result: { coins: number; stars: number } | null = null;
  let toastMsg: { text: string; t: number } | null = null;
  let flash: { lane: number; p: number; t: number } | null = null;
  let shake = 0;
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(key(), c);
  };
  const totalStars = () => c.stars.reduce((a, s) => a + s, 0);
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(totalStars(), c.coins);
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const region = (lvl: number) => Math.min(3, Math.floor(lvl / 6));

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; font?: string } = {}) => {
    g.globalAlpha = opts.off ? 0.4 : 1;
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 9);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(g, x, y, w, h / 2, 9);
    g.fill();
    if (kb && hits.length === focus) {
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      roundRectPath(g, x, y, w, h, 9);
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    g.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  const startBattle = (lvl: number) => {
    b = newBattle(c, lvl);
    screen = 'battle';
    sel = null;
    result = null;
    focus = 0;
    const fresh = KINDS.find((k) => DEFS[k].unlock === lvl && lvl > 0);
    if (fresh) toastMsg = { text: S.newUnit(S.units[fresh]!), t: time };
    beep(snd(), 196, 200, 'sawtooth', 0.04);
    beep(snd(), 294, 300, 'triangle', 0.04);
  };

  // ---- drawing ------------------------------------------------------------

  const castle = (g: CanvasRenderingContext2D, side: 0 | 1, bt: Battle) => {
    const top = side === 1;
    const y0 = top ? 44 : BOT + 12;
    const col = top ? '#78716c' : '#a8a29e';
    const dark = top ? '#44403c' : '#57534e';
    const sd = bt.sides[side];
    const dmg = 1 - sd.castle / sd.castleMax;
    g.fillStyle = col;
    g.fillRect(14, y0 + 14, W - 28, 50);
    for (let x = 14; x < W - 14; x += 16) g.fillRect(x, y0 + 6, 9, 10);
    for (const tx of [14, W / 2 - 22, W - 58]) {
      g.fillStyle = dark;
      g.fillRect(tx, y0 - 8, 44, 72);
      g.fillStyle = col;
      for (let k = 0; k < 3; k++) g.fillRect(tx + k * 16, y0 - 16, 10, 10);
      g.fillStyle = '#1c1917';
      roundRectPath(g, tx + 16, y0 + 14, 12, 18, 6);
      g.fill();
    }
    // Banners.
    for (const tx of [36, W / 2, W - 36]) {
      g.strokeStyle = '#1c1917';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(tx, y0 - 16);
      g.lineTo(tx, y0 - 36);
      g.stroke();
      const wave = rm() ? 0 : Math.sin(time * 4 + tx) * 2;
      g.fillStyle = SIDE_COL[side]!;
      g.beginPath();
      g.moveTo(tx, y0 - 36);
      g.lineTo(tx + 16, y0 - 32 + wave);
      g.lineTo(tx, y0 - 26);
      g.fill();
    }
    // Cracks as the wall weakens.
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 1.5;
    for (let k = 0; k < Math.floor(dmg * 8); k++) {
      const x = 30 + ((k * 97) % (W - 60));
      g.beginPath();
      g.moveTo(x, y0 + 16);
      g.lineTo(x + 6, y0 + 30);
      g.lineTo(x - 2, y0 + 44);
      g.stroke();
    }
    // Gate in each lane.
    for (const lx of LX) {
      g.fillStyle = '#292524';
      roundRectPath(g, lx - 12, top ? y0 + 34 : y0 + 14, 24, 30, 10);
      g.fill();
    }
    // HP bar.
    const by = top ? y0 + 56 : y0 + 2;
    g.fillStyle = 'rgba(0,0,0,0.55)';
    roundRectPath(g, 100, by - 2, W - 200, 10, 5);
    g.fill();
    g.fillStyle = side === 0 ? '#60a5fa' : '#f87171';
    roundRectPath(g, 100, by - 2, Math.max(0, (W - 200) * (sd.castle / sd.castleMax)), 10, 5);
    g.fill();
    text(g, `${Math.ceil(sd.castle)}`, W / 2, by + 3, '900 8px system-ui, sans-serif', '#fff', 'center');
  };

  const unit = (g: CanvasRenderingContext2D, u: Unit) => {
    const x = LX[u.lane]! + ((u.id * 37) % 21) - 10;
    const y = py(u.p);
    const dir = u.side === 0 ? -1 : 1;
    const walking = u.target === -2;
    const bob = walking && !rm() ? Math.abs(Math.sin(time * 10 + u.id)) * 2 : 0;
    const lunge = u.hit < 0.15 ? (1 - u.hit / 0.15) * 4 * dir : 0;
    const col = SIDE_COL[u.side]!;
    g.save();
    g.translate(x, y - bob + lunge);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.ellipse(0, 6 + bob, u.kind === 'ram' || u.kind === 'knight' ? 11 : 6, 3, 0, 0, Math.PI * 2);
    g.fill();
    if (u.kind === 'ram') {
      g.fillStyle = '#78350f';
      g.fillRect(-10, -8, 20, 14);
      g.fillStyle = '#451a03';
      g.fillRect(-3, -14 * (dir < 0 ? 1 : -0.1), 6, 14);
      g.fillStyle = col;
      g.fillRect(-10, -10, 20, 4);
      g.fillStyle = '#1c1917';
      for (const wx of [-7, 7]) {
        g.beginPath();
        g.arc(wx, 6, 3, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      if (u.kind === 'knight') {
        g.fillStyle = '#7c2d12';
        g.beginPath();
        g.ellipse(0, 1, 6, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.fillRect(-1.5, 8 * dir - 1.5, 3, 4);
      }
      // Body.
      g.fillStyle = u.kind === 'cleric' ? '#f8fafc' : u.kind === 'mage' ? '#6d28d9' : col;
      g.beginPath();
      g.moveTo(-5, 5);
      g.lineTo(5, 5);
      g.lineTo(3, -5);
      g.lineTo(-3, -5);
      g.closePath();
      g.fill();
      if (u.kind === 'cleric' || u.kind === 'mage') {
        g.fillStyle = col;
        g.fillRect(-5, 3, 10, 2);
      }
      g.fillStyle = '#fcd9b6';
      g.beginPath();
      g.arc(0, -8, 3.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = u.kind === 'knight' || u.kind === 'foot' || u.kind === 'spear' ? '#9ca3af' : col;
      g.beginPath();
      g.arc(0, -9, 3.6, Math.PI, Math.PI * 2);
      g.fill();
      // Weapon.
      g.strokeStyle = u.kind === 'archer' ? '#92400e' : '#d1d5db';
      g.lineWidth = 1.5;
      g.beginPath();
      if (u.kind === 'spear') {
        g.moveTo(5, 4);
        g.lineTo(5, -16 * 1);
      } else if (u.kind === 'archer') g.arc(5, -2, 6, -1.2, 1.2);
      else if (u.kind === 'mage' || u.kind === 'cleric') {
        g.moveTo(6, 5);
        g.lineTo(6, -12);
      } else {
        g.moveTo(5, 0);
        g.lineTo(9, -8 + lunge);
      }
      g.stroke();
      if (u.kind === 'mage') {
        g.fillStyle = `rgba(196,181,253,${0.6 + 0.4 * Math.sin(time * 6 + u.id)})`;
        g.beginPath();
        g.arc(6, -13, 2.6, 0, Math.PI * 2);
        g.fill();
      }
      if (u.kind === 'cleric') {
        g.fillStyle = '#fde047';
        g.fillRect(5, -15, 2, 6);
        g.fillRect(3, -13, 6, 2);
      }
      if (u.kind === 'foot') {
        g.fillStyle = col;
        g.fillRect(-8, -3, 4, 7);
      }
    }
    // Health bar.
    if (u.hp < u.max) {
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(-7, -19, 14, 3);
      g.fillStyle = u.side === 0 ? '#4ade80' : '#f87171';
      g.fillRect(-7, -19, 14 * Math.max(0, u.hp / u.max), 3);
    }
    g.restore();
  };

  const renderBattle = (g: CanvasRenderingContext2D, bt: Battle) => {
    const rg = REGION[region(bt.level)]!;
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * shake * 6, (Math.random() - 0.5) * shake * 6);
    const grass = g.createLinearGradient(0, 0, 0, H);
    grass.addColorStop(0, rg.grass[1]!);
    grass.addColorStop(0.5, rg.grass[0]!);
    grass.addColorStop(1, rg.grass[1]!);
    g.fillStyle = grass;
    g.fillRect(0, 0, W, H);
    // Tufts / rocks.
    for (let k = 0; k < 40; k++) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect((k * 83) % W, 120 + ((k * 53) % 380), 3, 2);
    }
    for (let l = 0; l < LANES; l++) {
      const hl = (sel && (kb ? l === kLane : true)) || (flash && flash.lane === l && time - flash.t < 0.3);
      g.fillStyle = rg.lane;
      g.globalAlpha = 0.75;
      g.fillRect(LX[l]! - 24, TOP - 6, 48, BOT - TOP + 20);
      g.globalAlpha = 1;
      if (hl) {
        g.fillStyle = sel === 'volley' ? 'rgba(250,204,21,0.14)' : 'rgba(255,255,255,0.12)';
        g.fillRect(LX[l]! - 24, TOP - 6, 48, BOT - TOP + 20);
        if (kb && l === kLane) {
          g.strokeStyle = '#fff';
          g.lineWidth = 2;
          g.strokeRect(LX[l]! - 24, TOP - 6, 48, BOT - TOP + 20);
        }
      }
      g.strokeStyle = 'rgba(0,0,0,0.15)';
      g.setLineDash([6, 10]);
      g.beginPath();
      g.moveTo(LX[l]!, TOP);
      g.lineTo(LX[l]!, BOT);
      g.stroke();
      g.setLineDash([]);
    }
    castle(g, 1, bt);
    castle(g, 0, bt);
    const sorted = [...bt.units].sort((a, z) => py(a.p) - py(z.p));
    for (const u of sorted) unit(g, u);
    for (const s of bt.shots) {
      const k = s.t / 0.35;
      const x0 = s.kind === 'castle' ? W / 2 + (LX[s.lane]! - W / 2) * 0.3 : LX[s.lane]!;
      const y0 = s.kind === 'castle' ? (s.side === 0 ? BOT + 30 : 80) : py(s.from);
      const x1 = LX[s.lane]!;
      const y1 = py(s.to);
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 14;
      if (s.kind === 'bolt') {
        g.fillStyle = '#c4b5fd';
        g.beginPath();
        g.arc(x, y, 4, 0, Math.PI * 2);
        g.fill();
      } else if (s.kind === 'heal') {
        g.fillStyle = '#86efac';
        text(g, '+', x1 + 6, y1 - 14 - k * 10, '900 12px system-ui, sans-serif', '#86efac', 'center');
      } else {
        g.strokeStyle = '#fef3c7';
        g.lineWidth = 1.6;
        const a = Math.atan2(y1 - y0, x1 - x0);
        g.beginPath();
        g.moveTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6);
        g.lineTo(x, y);
        g.stroke();
      }
    }
    if (flash && flash.p >= 0 && time - flash.t < 0.5) {
      g.globalAlpha = 1 - (time - flash.t) / 0.5;
      g.fillStyle = '#fde047';
      g.fillRect(LX[flash.lane]! - 24, py(flash.p + 12), 48, py(flash.p - 12) - py(flash.p + 12));
      g.globalAlpha = 1;
    }
    g.restore();
    // Top HUD.
    g.fillStyle = 'rgba(15,23,42,0.75)';
    g.fillRect(0, 0, W, 24);
    text(g, `${S.regions[region(bt.level)]} · ${S.battle(bt.level + 1)}`, 10, 12, '800 11px system-ui, sans-serif', '#f1f5f9', 'left', 220);
    const mm = Math.floor(bt.t / 60);
    const ss = Math.floor(bt.t % 60);
    text(g, `${mm}:${ss < 10 ? '0' : ''}${ss}`, W - 10, 12, '800 11px system-ui, sans-serif', '#cbd5e1', 'right');
    // Bottom: gold and cards.
    const me = bt.sides[0];
    g.fillStyle = 'rgba(15,23,42,0.92)';
    g.fillRect(0, 576, W, 64);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(0, 576, W, 6);
    g.fillStyle = '#facc15';
    g.fillRect(0, 576, (W * me.gold) / GOLD_CAP, 6);
    for (let k = 1; k < GOLD_CAP; k++) {
      g.fillStyle = 'rgba(15,23,42,0.8)';
      g.fillRect((W * k) / GOLD_CAP - 0.5, 576, 1, 6);
    }
    text(g, `🪙 ${Math.floor(me.gold)}`, 8, 566, '900 12px system-ui, sans-serif', '#fde047');
    const cards: (Kind | 'volley')[] = [...me.roster, 'volley'];
    const cw = Math.min(52, (W - 8) / cards.length - 4);
    const x0 = (W - cards.length * (cw + 4) + 4) / 2;
    cards.forEach((k, i) => {
      const x = x0 + i * (cw + 4);
      const y = 586;
      const cost = k === 'volley' ? 0 : DEFS[k].cost;
      const ready = k === 'volley' ? me.volleyCd <= 0 : me.gold >= cost;
      g.fillStyle = sel === k ? '#1d4ed8' : '#1e293b';
      roundRectPath(g, x, y, cw, 48, 8);
      g.fill();
      if (sel === k || (kb && hits.length === focus)) {
        g.strokeStyle = sel === k ? '#fde047' : '#fff';
        g.lineWidth = 2;
        roundRectPath(g, x, y, cw, 48, 8);
        g.stroke();
      }
      g.globalAlpha = ready ? 1 : 0.45;
      text(g, k === 'volley' ? '🎯' : ICON[k], x + cw / 2, y + 17, '17px system-ui, sans-serif', '#fff', 'center');
      text(g, k === 'volley' ? (me.volleyCd > 0 ? `${Math.ceil(me.volleyCd)}s` : S.volley) : `${cost}`, x + cw / 2, y + 38, '900 10px system-ui, sans-serif', k === 'volley' ? '#fde68a' : '#fde047', 'center', cw - 4);
      g.globalAlpha = 1;
      if (k !== 'volley' && !ready) {
        g.fillStyle = 'rgba(250,204,21,0.25)';
        g.fillRect(x, y + 48 - 48 * (me.gold / cost), cw, 48 * (me.gold / cost));
      }
      if (k === 'volley' && me.volleyCd > 0) {
        g.fillStyle = 'rgba(250,204,21,0.2)';
        g.fillRect(x, y + 48 * (me.volleyCd / VOLLEY_CD), cw, 48 * (1 - me.volleyCd / VOLLEY_CD));
      }
      hits.push({ x, y, w: cw, h: 48, on: () => (sel = sel === k ? null : k) });
    });
    if (sel) text(g, sel === 'volley' ? S.pickVolley : `${S.units[sel]} · ${S.unitHint[sel]}`, W / 2, 566, '700 10px system-ui, sans-serif', '#fff', 'center', W - 90);
    else if (bt.t < 8 && bt.level < 2) text(g, S.pick, W / 2, 566, '700 10px system-ui, sans-serif', '#fff', 'center', W - 90);
    // Lane tap areas go first so the cards (checked last-to-first) win any overlap.
    for (let l = 0; l < LANES; l++)
      hits.unshift({
        x: LX[l]! - 56,
        y: TOP - 10,
        w: 112,
        h: BOT - TOP + 40,
        on: () => laneTap(l, sel === 'volley' ? pOf(tapY) : -1),
      });
    if (toastMsg && time - toastMsg.t < 2.5) {
      g.fillStyle = 'rgba(15,23,42,0.88)';
      roundRectPath(g, 50, 280, W - 100, 40, 10);
      g.fill();
      text(g, toastMsg.text, W / 2, 300, '900 14px system-ui, sans-serif', '#fde047', 'center', W - 110);
    }
    if (bt.over !== null) renderResult(g, bt);
  };

  let tapY = -1;
  const laneTap = (l: number, p: number) => {
    if (!b || b.over !== null || !sel) return;
    if (sel === 'volley') {
      const at = p >= 0 ? p : frontline(l);
      if (volley(b, 0, l, at)) {
        flash = { lane: l, p: at, t: time };
        shake = 0.4;
        beep(snd(), 900, 60, 'triangle', 0.04);
        beep(snd(), 300, 200, 'sawtooth', 0.03);
        sel = null;
      }
      return;
    }
    if (spawn(b, 0, sel, l)) {
      flash = { lane: l, p: -1, t: time };
      beep(snd(), 440 + KINDS.indexOf(sel) * 60, 70, 'triangle', 0.04);
      haptic(ctx.settings.vibration, 12);
    } else beep(snd(), 140, 60, 'square', 0.03);
  };
  const frontline = (l: number) => {
    if (!b) return 50;
    let best = LANE;
    for (const u of b.units) if (u.side === 1 && u.lane === l) best = Math.min(best, u.p);
    return best === LANE ? 70 : Math.max(12, best);
  };

  const renderResult = (g: CanvasRenderingContext2D, bt: Battle) => {
    hits = [];
    g.fillStyle = 'rgba(2,6,23,0.8)';
    g.fillRect(0, 0, W, H);
    const win = bt.over === 0;
    text(g, win ? S.victory : S.defeat, W / 2, 200, '900 34px Georgia, serif', win ? '#fde047' : '#fca5a5', 'center');
    if (win && result) {
      for (let k = 0; k < 3; k++) text(g, '★', W / 2 - 44 + k * 44, 260, '900 40px system-ui, sans-serif', k < result.stars ? '#facc15' : '#334155', 'center');
    }
    if (result) text(g, S.reward(result.coins), W / 2, 312, '900 16px system-ui, sans-serif', '#fde68a', 'center');
    let y = 350;
    if (win && bt.level + 1 < LEVELS) {
      button(g, 70, y, W - 140, 46, S.next, '#16a34a', () => startBattle(bt.level + 1));
      y += 56;
    }
    button(g, 70, y, W - 140, 42, S.retry, '#b45309', () => startBattle(bt.level));
    button(g, 70, y + 52, W - 140, 42, S.toMap, '#334155', () => {
      b = null;
      screen = 'map';
      focus = 0;
    });
  };

  const tabs = (g: CanvasRenderingContext2D) => {
    button(g, 10, 596, (W - 30) / 2, 36, S.map, screen === 'map' ? '#1d4ed8' : '#1e293b', () => {
      screen = 'map';
      focus = 0;
    });
    button(g, 20 + (W - 30) / 2, 596, (W - 30) / 2, 36, S.armory, screen === 'armory' ? '#1d4ed8' : '#1e293b', () => {
      screen = 'armory';
      focus = 0;
    });
  };

  const renderMap = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(0.3, '#334155');
    bg.addColorStop(0.55, '#57534e');
    bg.addColorStop(1, '#365314');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Region bands with labels.
    for (let r = 0; r < 4; r++) {
      const y = 500 - r * 144 - 36;
      text(g, S.regions[r]!, W - 12, y + 128, '800 10px Georgia, serif', 'rgba(255,255,255,0.55)', 'right');
    }
    text(g, 'Stormhold', W / 2, 26, '900 26px Georgia, serif', '#e0e7ff', 'center');
    text(g, `${S.stars(totalStars(), LEVELS * 3)} · ${S.coins(c.coins)}`, W / 2, 50, '800 12px system-ui, sans-serif', '#fde047', 'center');
    // Path.
    g.strokeStyle = 'rgba(253,230,138,0.5)';
    g.lineWidth = 4;
    g.setLineDash([6, 6]);
    g.beginPath();
    NODES.forEach((n, i) => (i ? g.lineTo(n.x, n.y) : g.moveTo(n.x, n.y)));
    g.stroke();
    g.setLineDash([]);
    NODES.forEach((n, i) => {
      const open = i <= c.unlocked;
      const st = c.stars[i]!;
      const cur = i === c.unlocked;
      const r = cur ? 19 + (rm() ? 0 : Math.sin(time * 3) * 1.5) : 16;
      g.fillStyle = !open ? '#1e293b' : st ? '#b45309' : '#2563eb';
      g.beginPath();
      g.arc(n.x, n.y, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = kb && hits.length === focus ? '#fff' : cur ? '#fde047' : 'rgba(0,0,0,0.4)';
      g.lineWidth = kb && hits.length === focus ? 3 : 2;
      g.stroke();
      text(g, open ? `${i + 1}` : '🔒', n.x, n.y + 1, '900 12px system-ui, sans-serif', '#fff', 'center');
      if (st) text(g, '★'.repeat(st), n.x, n.y + 24, '900 9px system-ui, sans-serif', '#facc15', 'center');
      hits.push({ x: n.x - 22, y: n.y - 22, w: 44, h: 44, off: !open, on: () => startBattle(i) });
    });
    if (c.wins > 0) button(g, W - 100, 74, 88, 28, S.finish, '#475569', finish, { font: '800 10px system-ui, sans-serif' });
    tabs(g);
  };

  const renderArmory = (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#1c1917';
    g.fillRect(0, 0, W, H);
    text(g, S.armory, W / 2, 26, '900 22px Georgia, serif', '#fde68a', 'center');
    text(g, S.coins(c.coins), W / 2, 50, '900 13px system-ui, sans-serif', '#fde047', 'center');
    let y = 66;
    const row = (icon: string, name: string, hint: string, lvl: number, cost: number, can: boolean, on: () => boolean, lockedTxt?: string) => {
      g.fillStyle = 'rgba(255,255,255,0.05)';
      roundRectPath(g, 10, y, W - 20, 50, 9);
      g.fill();
      text(g, icon, 30, y + 25, '18px system-ui, sans-serif', '#fff', 'center');
      text(g, name, 50, y + 16, '800 12px system-ui, sans-serif', lockedTxt ? '#64748b' : '#f5f5f4');
      text(g, lockedTxt ?? hint, 50, y + 33, '600 9px system-ui, sans-serif', '#a8a29e', 'left', 150);
      if (!lockedTxt) {
        for (let k = 0; k < UP_MAX; k++) {
          g.fillStyle = k < lvl ? '#f59e0b' : 'rgba(255,255,255,0.12)';
          roundRectPath(g, 50 + 92 + k * 10, y + 11, 7, 10, 2);
          g.fill();
        }
        button(g, W - 98, y + 9, 80, 32, lvl >= UP_MAX ? S.max : `🪙 ${cost}`, '#92400e', () => {
          if (on()) {
            beep(snd(), 880, 100, 'triangle', 0.05);
            save();
          }
        }, { off: lvl >= UP_MAX || !can, font: '800 11px system-ui, sans-serif' });
      }
      y += 56;
    };
    for (const k of KINDS) {
      const lvl = c.level[k];
      const locked = DEFS[k].unlock > c.unlocked;
      row(ICON[k], `${S.units[k]} · ${DEFS[k].cost}🪙`, S.unitHint[k]!, lvl, upCost(lvl), c.coins >= upCost(lvl), () => upgradeUnit(c, k), locked ? S.locked(DEFS[k].unlock + 1) : undefined);
    }
    row('🏰', S.castle, S.castleHint, c.castle, castleCost(c.castle), c.coins >= castleCost(c.castle), () => upgradeCastle(c));
    row('💰', S.income, S.incomeHint, c.income, incomeCost(c.income), c.coins >= incomeCost(c.income), () => upgradeIncome(c));
    tabs(g);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'battle' && b) renderBattle(g, b);
    else if (screen === 'armory') renderArmory(g);
    else renderMap(g);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), c);
    ctx.onShareText?.(S.share(totalStars(), c.wins));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    shake = Math.max(0, shake - dt * 2);
    if (screen === 'battle' && b && b.over === null) {
      think(b, 1, b.ai, dt, 0.8);
      let castleHit = false;
      let hitSnd = 0;
      for (const e of step(b, dt)) {
        if (e.t === 'castle') castleHit = true;
        else if (e.t === 'hit') hitSnd++;
        else if (e.t === 'die' && e.side === 1) beep(snd(), 520, 40, 'triangle', 0.02);
        else if (e.t === 'win') {
          result = settle(c, b);
          save();
          if (e.side === 0) for (let k = 0; k < 5; k++) beep(snd(), 392 * 2 ** (k / 4), 200, 'triangle', 0.05);
          else beep(snd(), 147, 600, 'sawtooth', 0.05);
          haptic(ctx.settings.vibration, [80, 40, 80]);
          focus = 0;
        }
      }
      if (castleHit) {
        shake = Math.max(shake, 0.15);
        if (Math.random() < 0.3) beep(snd(), 80, 60, 'square', 0.03);
      }
      if (hitSnd && Math.random() < 0.15) beep(snd(), 200 + Math.random() * 200, 20, 'square', 0.015);
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    if (!restored.has(k)) {
      const saved = readJSON<Career | null>(k, null);
      c = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS && saved.level ? saved : newCareer(Date.now() | 0, diff());
    }
    restored.add(k);
    b = null;
    screen = 'map';
    sel = null;
    result = null;
    ended = false;
    lastStatus = '';
    focus = c.unlocked;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __storm: () => ({ c, b }) });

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
        tapY = a.y;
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
      if (screen === 'battle' && b && b.over === null) {
        const cards: (Kind | 'volley')[] = [...b.sides[0].roster, 'volley'];
        if (a.type === 'direction' && a.pressed) {
          if (a.dir === 'left' || a.dir === 'right') {
            const i = sel ? cards.indexOf(sel) : -1;
            sel = cards[(i + (a.dir === 'left' ? cards.length - 1 : 1) + cards.length) % cards.length]!;
          } else kLane = (kLane + (a.dir === 'up' ? 1 : LANES - 1)) % LANES;
        } else if (a.type === 'primary') laneTap(kLane, -1);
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
