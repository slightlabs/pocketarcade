import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  buy,
  champion,
  choose,
  evolved,
  healAll,
  MOVES,
  movesAt,
  mustSwap,
  newCareer,
  PRICES,
  REGION_LIST,
  REGIONS,
  score,
  SPECIES,
  STARTERS,
  stats,
  swapBox,
  TEAM,
  turn,
  wardenBattle,
  wildBattle,
  xpNext,
  type Action,
  type Bag,
  type Battle,
  type Career,
  type Line,
  type Mon,
} from './logic';

export const W = 360;
export const H = 640;
const EL_COL = [
  ['#f97316', '#fde047', '#9a3412'],
  ['#0ea5e9', '#bae6fd', '#075985'],
  ['#22c55e', '#bbf7d0', '#166534'],
  ['#eab308', '#fef08a', '#854d0e'],
  ['#a8a29e', '#e7e5e4', '#57534e'],
  ['#818cf8', '#e0e7ff', '#3730a3'],
  ['#94a3b8', '#e2e8f0', '#475569'],
];
const SCENE: [string, string, string][] = [
  ['#7dd3fc', '#bbf7d0', '#4d7c0f'],
  ['#fdba74', '#fef3c7', '#a16207'],
  ['#38bdf8', '#e0f2fe', '#eab308'],
  ['#475569', '#a5b4fc', '#3f6212'],
  ['#166534', '#86efac', '#14532d'],
  ['#c2410c', '#fed7aa', '#78350f'],
  ['#450a0a', '#f97316', '#292524'],
  ['#c4b5fd', '#f5f3ff', '#e2e8f0'],
];
const FOE = { x: 252, y: 232, s: 30 };
const ME = { x: 104, y: 404, s: 40 };

type Screen = 'start' | 'world' | 'camp' | 'battle';
type Menu = 'main' | 'fight' | 'bag' | 'team';
interface Msg {
  text: string;
  line?: Line;
  dur: number;
}

export default function createWildbond(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `wildbond:career:${diff()}`;
  let c: Career = newCareer(Date.now() | 0, diff());
  let screen: Screen = 'start';
  let b: Battle | null = null;
  let menu: Menu = 'main';
  let queue: Msg[] = [];
  let msgT = 0;
  let current: Msg | null = null;
  let shown = { me: 0, foe: 0, meIdx: 0, foeIdx: 0, meHp: 0, foeHp: 0 };
  let anim: { kind: string; who: 'me' | 'foe'; t: number; data?: number } | null = null;
  let pops: { text: string; x: number; y: number; t: number; col: string }[] = [];
  let campSel = -1;
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let badgeMsg = '';
  let lastText = '';
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(key(), c);
  };
  const caughtN = () => c.caught.filter(Boolean).length;
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(c.badges, caughtN());
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const nameOf = (m: { sp: number; lvl: number }) => S.species[m.sp]![evolved(m) ? 1 : 0]!;

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; font?: string; sub?: string } = {}) => {
    g.globalAlpha = opts.off ? 0.4 : 1;
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 10);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(g, x, y, w, h / 2, 10);
    g.fill();
    if (kb && hits.length === focus) {
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      roundRectPath(g, x, y, w, h, 10);
      g.stroke();
    }
    if (opts.sub) {
      text(g, label, x + w / 2, y + h / 2 - 7, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 8);
      text(g, opts.sub, x + w / 2, y + h / 2 + 9, '700 9px system-ui, sans-serif', 'rgba(255,255,255,0.8)', 'center', w - 8);
    } else text(g, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    g.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  // ---- creatures ------------------------------------------------------------

  const eye = (g: CanvasRenderingContext2D, x: number, y: number, r: number, blink: boolean) => {
    if (blink) {
      g.strokeStyle = '#111827';
      g.lineWidth = Math.max(1, r * 0.4);
      g.beginPath();
      g.moveTo(x - r, y);
      g.lineTo(x + r, y);
      g.stroke();
      return;
    }
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#111827';
    g.beginPath();
    g.arc(x + r * 0.3, y, r * 0.55, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(x + r * 0.45, y - r * 0.3, r * 0.2, 0, Math.PI * 2);
    g.fill();
  };
  const accessory = (g: CanvasRenderingContext2D, el: number, x: number, y: number, s: number, t: number) => {
    const [a, l, d] = EL_COL[el]!;
    if (el === 0) {
      const f = rm() ? 0 : Math.sin(t * 12) * s * 0.06;
      g.fillStyle = a!;
      g.beginPath();
      g.moveTo(x - s * 0.2, y);
      g.quadraticCurveTo(x - s * 0.3, y - s * 0.6 + f, x, y - s * 0.9 + f);
      g.quadraticCurveTo(x + s * 0.3, y - s * 0.6, x + s * 0.2, y);
      g.fill();
      g.fillStyle = l!;
      g.beginPath();
      g.moveTo(x - s * 0.1, y);
      g.quadraticCurveTo(x, y - s * 0.5 + f, x + s * 0.1, y);
      g.fill();
    } else if (el === 1) {
      g.fillStyle = l!;
      g.beginPath();
      g.moveTo(x - s * 0.25, y);
      g.lineTo(x, y - s * 0.55);
      g.lineTo(x + s * 0.25, y);
      g.fill();
    } else if (el === 2) {
      g.fillStyle = a!;
      g.beginPath();
      g.ellipse(x - s * 0.15, y - s * 0.3, s * 0.12, s * 0.3, -0.5, 0, Math.PI * 2);
      g.ellipse(x + s * 0.15, y - s * 0.3, s * 0.12, s * 0.3, 0.5, 0, Math.PI * 2);
      g.fill();
    } else if (el === 3) {
      g.fillStyle = l!;
      g.strokeStyle = d!;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + s * 0.25, y - s * 0.35);
      g.lineTo(x + s * 0.05, y - s * 0.35);
      g.lineTo(x + s * 0.3, y - s * 0.75);
      g.lineTo(x - s * 0.1, y - s * 0.3);
      g.lineTo(x + s * 0.08, y - s * 0.3);
      g.closePath();
      g.fill();
      g.stroke();
    } else if (el === 4) {
      g.fillStyle = d!;
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.moveTo(x + k * s * 0.22 - s * 0.1, y);
        g.lineTo(x + k * s * 0.22, y - s * (0.35 + (k === 0 ? 0.15 : 0)));
        g.lineTo(x + k * s * 0.22 + s * 0.1, y);
        g.fill();
      }
    } else {
      g.strokeStyle = l!;
      g.lineWidth = Math.max(1.5, s * 0.08);
      g.beginPath();
      g.arc(x, y - s * 0.3, s * 0.22, Math.PI * 0.2, Math.PI * 1.8);
      g.stroke();
    }
  };

  /** Draw a creature standing at (x, y) facing right (dir 1) or left (dir -1). */
  const drawMon = (g: CanvasRenderingContext2D, sp: number, evo: boolean, x: number, y: number, size: number, dir: 1 | -1, t: number, blink = false) => {
    const spc = SPECIES[sp]!;
    const [a, l, d] = EL_COL[spc.el]!;
    const s = size * (evo ? 1.25 : 1);
    const bob = rm() ? 0 : Math.sin(t * 3 + sp) * s * 0.04;
    g.save();
    g.translate(x, y);
    g.scale(dir, 1);
    // Shadow.
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath();
    g.ellipse(0, 0, s * 0.9, s * 0.2, 0, 0, Math.PI * 2);
    g.fill();
    const body = (cx: number, cy: number, rx: number, ry: number) => {
      const gr = g.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, 1, cx, cy, Math.max(rx, ry));
      gr.addColorStop(0, l!);
      gr.addColorStop(0.35, a!);
      gr.addColorStop(1, d!);
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    };
    if (spc.shape === 'blob') {
      if (evo) accessory(g, spc.el, 0, -s * 1.55 + bob, s * 0.9, t);
      body(0, -s * 0.8 + bob, s * 0.95, s * 0.8 - bob * 0.5);
      g.fillStyle = l!;
      g.beginPath();
      g.ellipse(s * 0.1, -s * 0.55 + bob, s * 0.5, s * 0.35, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = d!;
      for (const fx of [-0.45, 0.45]) {
        g.beginPath();
        g.ellipse(s * fx, -s * 0.05, s * 0.22, s * 0.1, 0, 0, Math.PI * 2);
        g.fill();
      }
      eye(g, s * 0.15, -s * 1.0 + bob, s * 0.14, blink);
      eye(g, s * 0.55, -s * 1.0 + bob, s * 0.12, blink);
      if (!evo) accessory(g, spc.el, -s * 0.1, -s * 1.5 + bob, s * 0.6, t);
    } else if (spc.shape === 'quad') {
      accessory(g, spc.el, -s * 1.05, -s * 0.9 + bob, s * (evo ? 0.9 : 0.7), t);
      g.fillStyle = d!;
      for (const lx of [-0.6, -0.25, 0.35, 0.7]) g.fillRect(s * lx - s * 0.1, -s * 0.6, s * 0.2, s * 0.6);
      body(0, -s * 0.85 + bob, s * 1.0, s * 0.5);
      if (evo) {
        g.fillStyle = d!;
        for (let k = 0; k < 7; k++) {
          const an = -Math.PI * 0.9 + (k / 6) * Math.PI * 1.1;
          g.beginPath();
          g.moveTo(s * 0.8 + Math.cos(an) * s * 0.35, -s * 1.35 + Math.sin(an) * s * 0.35 + bob);
          g.lineTo(s * 0.8 + Math.cos(an) * s * 0.75, -s * 1.35 + Math.sin(an) * s * 0.75 + bob);
          g.lineTo(s * 0.8 + Math.cos(an + 0.3) * s * 0.35, -s * 1.35 + Math.sin(an + 0.3) * s * 0.35 + bob);
          g.fill();
        }
      }
      body(s * 0.85, -s * 1.35 + bob, s * 0.48, s * 0.42);
      g.fillStyle = a!;
      for (const ex of [0.6, 1.0]) {
        g.beginPath();
        g.moveTo(s * ex - s * 0.15, -s * 1.65 + bob);
        g.lineTo(s * ex, -s * 2.05 + bob);
        g.lineTo(s * ex + s * 0.15, -s * 1.65 + bob);
        g.fill();
      }
      eye(g, s * 1.0, -s * 1.42 + bob, s * 0.12, blink);
      g.fillStyle = d!;
      g.beginPath();
      g.arc(s * 1.28, -s * 1.28 + bob, s * 0.05, 0, Math.PI * 2);
      g.fill();
    } else if (spc.shape === 'bird') {
      const flap = rm() ? 0 : Math.sin(t * 9 + sp) * 0.5;
      g.fillStyle = d!;
      g.beginPath();
      g.moveTo(-s * 0.5, -s * 1.0 + bob);
      g.lineTo(-s * 1.2, -s * 0.8 + bob);
      g.lineTo(-s * 1.1, -s * 1.15 + bob);
      g.fill();
      g.fillStyle = d!;
      g.fillRect(-s * 0.15, -s * 0.5, s * 0.08, s * 0.5);
      g.fillRect(s * 0.15, -s * 0.5, s * 0.08, s * 0.5);
      body(0, -s * 1.0 + bob, s * 0.7, s * 0.6);
      g.save();
      g.translate(-s * 0.1, -s * 1.1 + bob);
      g.rotate(-0.5 - flap);
      g.fillStyle = a!;
      g.beginPath();
      g.ellipse(-s * 0.5, 0, s * (evo ? 0.85 : 0.6), s * 0.25, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      body(s * 0.5, -s * 1.6 + bob, s * 0.4, s * 0.38);
      if (evo) accessory(g, spc.el, s * 0.4, -s * 1.9 + bob, s * 0.6, t);
      g.fillStyle = '#f59e0b';
      g.beginPath();
      g.moveTo(s * 0.85, -s * 1.65 + bob);
      g.lineTo(s * 1.15, -s * 1.55 + bob);
      g.lineTo(s * 0.85, -s * 1.45 + bob);
      g.fill();
      eye(g, s * 0.62, -s * 1.68 + bob, s * 0.1, blink);
    } else if (spc.shape === 'sprite') {
      const fy = -s * 1.5 + bob * 3;
      const glow = g.createRadialGradient(0, fy, 1, 0, fy, s * (evo ? 1.4 : 1.1));
      glow.addColorStop(0, l! + 'aa');
      glow.addColorStop(1, l! + '00');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(0, fy, s * (evo ? 1.4 : 1.1), 0, Math.PI * 2);
      g.fill();
      for (let k = 1; k <= 3; k++) {
        g.globalAlpha = 0.7 - k * 0.18;
        g.fillStyle = a!;
        g.beginPath();
        g.arc(-s * 0.15 * k + (rm() ? 0 : Math.sin(t * 4 + k) * s * 0.1), fy + s * 0.35 * k + s * 0.2, s * (0.3 - k * 0.06), 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      body(0, fy, s * 0.6, s * 0.6);
      accessory(g, spc.el, 0, fy - s * 0.5, s * 0.7, t);
      if (evo) {
        g.strokeStyle = l!;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(0, fy - s * 0.9, s * 0.45, s * 0.12, 0, 0, Math.PI * 2);
        g.stroke();
      }
      eye(g, s * 0.05, fy - s * 0.05, s * 0.15, blink);
      eye(g, s * 0.38, fy - s * 0.05, s * 0.13, blink);
    } else if (spc.shape === 'serpent') {
      const n = evo ? 9 : 7;
      const pts: [number, number, number][] = [];
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1);
        pts.push([-s * 1.1 + u * s * 1.7, -s * 0.3 - u * s * 1.0 + Math.sin(u * 5 + (rm() ? 0 : t * 3)) * s * 0.18, s * (0.18 + u * 0.22)]);
      }
      for (const [px, pY, r] of pts) body(px, pY, r, r);
      const [hx, hy] = pts[n - 1]!;
      body(hx + s * 0.2, hy - s * 0.15, s * 0.45, s * 0.36);
      accessory(g, spc.el, hx, hy - s * 0.4, s * 0.6, t);
      if (evo) {
        g.fillStyle = l!;
        for (const o of [-0.15, 0.15]) {
          g.beginPath();
          g.moveTo(hx + s * o, hy - s * 0.4);
          g.lineTo(hx + s * o - s * 0.1, hy - s * 0.85);
          g.lineTo(hx + s * o + s * 0.1, hy - s * 0.45);
          g.fill();
        }
      }
      eye(g, hx + s * 0.35, hy - s * 0.25, s * 0.11, blink);
    } else {
      // golem
      g.fillStyle = d!;
      g.fillRect(-s * 0.55, -s * 0.55, s * 0.35, s * 0.55);
      g.fillRect(s * 0.2, -s * 0.55, s * 0.35, s * 0.55);
      const blk = (bx: number, by: number, bw: number, bh: number, col: string) => {
        g.fillStyle = col;
        roundRectPath(g, bx, by, bw, bh, s * 0.12);
        g.fill();
      };
      blk(-s * 0.75, -s * 1.5 + bob, s * 1.5, s * 1.0, a!);
      blk(-s * 0.6, -s * 1.45 + bob, s * 0.8, s * 0.3, l!);
      blk(-s * 1.15, -s * 1.4 + bob, s * 0.4, s * 0.9, d!);
      blk(s * 0.75, -s * 1.4 + bob, s * 0.4, s * 0.9, d!);
      blk(-s * 0.4, -s * 2.05 + bob, s * 0.8, s * 0.6, a!);
      if (evo) {
        g.fillStyle = l!;
        for (const cx of [-0.95, 0.95]) {
          g.beginPath();
          g.moveTo(s * cx - s * 0.15, -s * 1.4 + bob);
          g.lineTo(s * cx, -s * 1.85 + bob);
          g.lineTo(s * cx + s * 0.15, -s * 1.4 + bob);
          g.fill();
        }
      }
      accessory(g, spc.el, 0, -s * 2.05 + bob, s * 0.55, t);
      g.fillStyle = blink ? d! : '#fde047';
      g.fillRect(-s * 0.2, -s * 1.85 + bob, s * 0.14, s * 0.1);
      g.fillRect(s * 0.12, -s * 1.85 + bob, s * 0.14, s * 0.1);
    }
    g.restore();
  };
  const blinkAt = (seed: number) => !rm() && (time * 0.4 + seed * 0.37) % 4 < 0.12;

  // ---- screens ---------------------------------------------------------------

  const hpBar = (g: CanvasRenderingContext2D, x: number, y: number, w: number, hp: number, max: number) => {
    const k = Math.max(0, Math.min(1, hp / max));
    g.fillStyle = 'rgba(0,0,0,0.35)';
    roundRectPath(g, x, y, w, 7, 3.5);
    g.fill();
    g.fillStyle = k > 0.5 ? '#22c55e' : k > 0.2 ? '#eab308' : '#ef4444';
    roundRectPath(g, x, y, w * k, 7, 3.5);
    g.fill();
  };
  const elChip = (g: CanvasRenderingContext2D, el: number, x: number, y: number) => {
    g.fillStyle = EL_COL[el]![0]!;
    roundRectPath(g, x, y - 7, 40, 14, 7);
    g.fill();
    text(g, S.elements[el]!, x + 20, y, '800 8px system-ui, sans-serif', '#fff', 'center', 38);
  };

  const renderStart = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#7dd3fc');
    bg.addColorStop(0.6, '#bbf7d0');
    bg.addColorStop(1, '#4d7c0f');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    text(g, 'Wildbond', W / 2, 70, '900 38px Georgia, serif', '#14532d', 'center');
    text(g, S.choose, W / 2, 112, '800 14px system-ui, sans-serif', '#166534', 'center');
    STARTERS.forEach((sp, i) => {
      const y = 170 + i * 140;
      g.fillStyle = 'rgba(255,255,255,0.45)';
      roundRectPath(g, 24, y, W - 48, 124, 16);
      g.fill();
      if (kb && hits.length === focus) {
        g.strokeStyle = '#14532d';
        g.lineWidth = 3;
        g.stroke();
      }
      drawMon(g, sp, false, 100, y + 108, 34, 1, time, blinkAt(sp));
      text(g, S.species[sp]![0]!, 170, y + 46, '900 18px Georgia, serif', '#14532d');
      elChip(g, SPECIES[sp]!.el, 170, y + 72);
      hits.push({
        x: 24,
        y,
        w: W - 48,
        h: 124,
        on: () => {
          choose(c, sp);
          screen = 'world';
          focus = 0;
          beep(snd(), 660, 120, 'triangle', 0.05);
          beep(snd(), 990, 200, 'triangle', 0.05);
          save();
        },
      });
    });
  };

  const teamRow = (g: CanvasRenderingContext2D, y: number, onTap?: (i: number) => void) => {
    for (let i = 0; i < TEAM; i++) {
      const m = c.team[i];
      const x = 10 + i * 86;
      g.fillStyle = campSel === i && onTap ? 'rgba(250,204,21,0.35)' : 'rgba(255,255,255,0.12)';
      roundRectPath(g, x, y, 82, 84, 10);
      g.fill();
      if (onTap && kb && hits.length === focus) {
        g.strokeStyle = '#fff';
        g.lineWidth = 2.5;
        g.stroke();
      }
      if (m) {
        drawMon(g, m.sp, evolved(m), x + 41, y + 54, 16, 1, time + i, blinkAt(i));
        text(g, nameOf(m), x + 41, y + 64, '800 9px system-ui, sans-serif', '#fff', 'center', 78);
        hpBar(g, x + 8, y + 71, 50, m.hp, stats(m).hp);
        text(g, S.lv(m.lvl), x + 76, y + 75, '800 8px system-ui, sans-serif', '#fde68a', 'right');
      }
      if (onTap) hits.push({ x, y, w: 82, h: 84, on: () => onTap(i) });
    }
  };

  const renderWorld = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1e293b');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    text(g, 'Wildbond', 12, 20, '900 18px Georgia, serif', '#bbf7d0');
    text(g, `${S.badges(c.badges)}  ${S.dex(caughtN(), SPECIES.length)}  ${S.coins(c.coins)}`, W - 12, 20, '800 11px system-ui, sans-serif', '#fde68a', 'right');
    teamRow(g, 36);
    let y = 128;
    for (let r = 0; r < REGIONS; r++) {
      const open = r <= c.badges;
      const [s0, s1, s2] = SCENE[r]!;
      const gr = g.createLinearGradient(0, y, 0, y + 50);
      gr.addColorStop(0, s0);
      gr.addColorStop(0.6, s1);
      gr.addColorStop(1, s2);
      g.globalAlpha = open ? 1 : 0.35;
      g.fillStyle = gr;
      roundRectPath(g, 10, y, W - 20, 50, 10);
      g.fill();
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(15,23,42,0.45)';
      roundRectPath(g, 10, y, 150, 50, 10);
      g.fill();
      text(g, `${r + 1}. ${S.regions[r]}`, 18, y + 17, '900 12px Georgia, serif', '#fff', 'left', 140);
      const reg = REGION_LIST[r]!;
      text(g, `${S.lv(reg.lvl)} · ${r < c.badges ? S.beaten : S.wardens[r]}`, 18, y + 35, '700 9px system-ui, sans-serif', 'rgba(255,255,255,0.85)', 'left', 140);
      if (open) {
        button(g, 166, y + 8, 88, 34, S.explore, '#15803d', () => startBattle(wildBattle(c, r)), { font: '800 11px system-ui, sans-serif' });
        button(g, 260, y + 8, 88, 34, r < c.badges ? '⚔ ×' : S.warden, '#b91c1c', () => startBattle(wardenBattle(c, r)), { font: '800 11px system-ui, sans-serif' });
      } else text(g, '🔒', W - 30, y + 25, '16px system-ui, sans-serif', '#fff', 'center');
      y += 54;
    }
    button(g, 10, H - 46, W - 120, 38, S.camp, '#7c3aed', () => {
      screen = 'camp';
      campSel = -1;
      focus = 0;
    });
    button(g, W - 104, H - 46, 94, 38, S.finish, '#334155', finish, { font: '800 11px system-ui, sans-serif' });
  };

  const renderCamp = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(1, '#3b0764');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Campfire.
    const fx = W - 40;
    const fl = rm() ? 0 : Math.sin(time * 10) * 3;
    g.fillStyle = '#78350f';
    g.fillRect(fx - 14, 44, 28, 5);
    g.fillStyle = '#f97316';
    g.beginPath();
    g.moveTo(fx - 10, 44);
    g.quadraticCurveTo(fx, 14 + fl, fx + 10, 44);
    g.fill();
    g.fillStyle = '#fde047';
    g.beginPath();
    g.moveTo(fx - 5, 44);
    g.quadraticCurveTo(fx, 26 - fl, fx + 5, 44);
    g.fill();
    text(g, S.camp, 12, 22, '900 20px Georgia, serif', '#e9d5ff');
    text(g, S.coins(c.coins), 12, 46, '800 12px system-ui, sans-serif', '#fde68a');
    button(g, 10, 62, W - 20, 38, S.heal, '#16a34a', () => {
      healAll(c);
      beep(snd(), 523, 100, 'sine', 0.04);
      beep(snd(), 784, 200, 'sine', 0.04);
      save();
    });
    text(g, S.shop, 12, 118, '900 14px Georgia, serif', '#e9d5ff');
    let y = 128;
    for (const k of ['tonic', 'lantern', 'great'] as (keyof Bag)[]) {
      g.fillStyle = 'rgba(255,255,255,0.07)';
      roundRectPath(g, 10, y, W - 20, 40, 9);
      g.fill();
      text(g, `${k === 'tonic' ? '🧪' : '🏮'} ${S.items[k]} ×${c.bag[k]}`, 20, y + 14, '800 12px system-ui, sans-serif', '#fff', 'left', 200);
      text(g, S.itemHint[k]!, 20, y + 29, '600 9px system-ui, sans-serif', '#c4b5fd', 'left', 200);
      button(g, W - 100, y + 5, 82, 30, `🪙 ${PRICES[k]}`, '#92400e', () => {
        if (buy(c, k)) {
          beep(snd(), 880, 80, 'triangle', 0.04);
          save();
        }
      }, { off: c.coins < PRICES[k], font: '800 11px system-ui, sans-serif' });
      y += 44;
    }
    text(g, S.team, 12, y + 10, '900 14px Georgia, serif', '#e9d5ff');
    teamRow(g, y + 20, (i) => (campSel = campSel === i ? -1 : i));
    y += 112;
    text(g, S.box, 12, y, '700 9px system-ui, sans-serif', '#c4b5fd', 'left', W - 24);
    c.box.slice(0, 18).forEach((m, i) => {
      const bx = 10 + (i % 6) * 57;
      const by = y + 10 + Math.floor(i / 6) * 56;
      g.fillStyle = 'rgba(255,255,255,0.08)';
      roundRectPath(g, bx, by, 53, 52, 8);
      g.fill();
      if (kb && hits.length === focus) {
        g.strokeStyle = '#fff';
        g.lineWidth = 2;
        g.stroke();
      }
      drawMon(g, m.sp, evolved(m), bx + 26, by + 38, 11, 1, time + i);
      text(g, S.lv(m.lvl), bx + 26, by + 46, '800 8px system-ui, sans-serif', '#fde68a', 'center');
      hits.push({
        x: bx,
        y: by,
        w: 53,
        h: 52,
        on: () => {
          const slot = campSel >= 0 ? campSel : c.team.length < TEAM ? c.team.length : -1;
          if (slot >= 0 && swapBox(c, slot, i)) {
            beep(snd(), 660, 80, 'triangle', 0.04);
            save();
          }
        },
      });
    });
    button(g, 10, H - 46, W - 20, 38, S.back, '#334155', () => {
      screen = 'world';
      focus = 0;
    });
  };

  // ---- battle -------------------------------------------------------------------

  const startBattle = (bt: Battle) => {
    if (!c.team.some((m) => m.hp > 0)) healAll(c);
    b = bt;
    screen = 'battle';
    menu = 'main';
    queue = [];
    current = null;
    pops = [];
    badgeMsg = '';
    const me = c.team[bt.me]!;
    const f = bt.foes[0]!;
    shown = { me: 1, foe: 1, meIdx: bt.me, foeIdx: 0, meHp: me.hp, foeHp: f.hp };
    anim = { kind: 'enter', who: 'foe', t: 0 };
    push(bt.wild ? S.wild(nameOf(f)) : S.sends(S.wardens[bt.region]!, nameOf(f)), 1.2);
    push(S.go(nameOf(me)), 0.9);
    focus = 0;
    beep(snd(), bt.wild ? 523 : 330, 150, 'square', 0.04);
    beep(snd(), bt.wild ? 659 : 247, 250, 'square', 0.04);
  };
  const push = (t: string, dur = 0.9, line?: Line) => queue.push({ text: t, dur, line });
  const who = (w: 'me' | 'foe') => (w === 'me' ? nameOf(c.team[shown.meIdx]!) : nameOf(b!.foes[shown.foeIdx]!));
  const narrate = (lines: Line[]) => {
    if (!b) return;
    for (const l of lines) {
      switch (l.t) {
        case 'move':
          push(S.used(who(l.who), S.moves[l.move]!), 0.75, l);
          break;
        case 'miss':
          push(S.missed, 0.7, l);
          break;
        case 'dmg':
          push(l.eff > 1 ? S.superEff : l.eff < 1 ? S.weak : '', l.eff !== 1 ? 0.8 : 0.45, l);
          break;
        case 'heal':
          push(S.healed(who(l.who), l.amt), 0.8, l);
          break;
        case 'stat':
          push(l.stat === 'dot' ? S.burning(who(l.who)) : l.up ? S.rose(who(l.who), S.stat[l.stat]!) : S.fell(who(l.who), S.stat[l.stat]!), 0.8, l);
          break;
        case 'dot':
          push(S.hurt(who(l.who), l.amt), 0.8, l);
          break;
        case 'faint':
          push(S.fainted(who(l.who)), 1, l);
          break;
        case 'send':
          push(S.sends(S.wardens[b.region]!, nameOf(b.foes[l.idx]!)), 1, l);
          break;
        case 'swap':
          push(S.go(nameOf(c.team[l.idx]!)), 0.9, l);
          break;
        case 'xp': {
          const m = c.team[l.idx]!;
          push(S.gained(nameOf({ sp: m.sp, lvl: m.lvl - l.levels }), l.amt), 0.7, l);
          if (l.levels) push(S.grew(nameOf(m), m.lvl), 0.9, l);
          if (l.evolved) push(S.evolvedTo(S.species[m.sp]![0]!, S.species[m.sp]![1]!), 1.6, { ...l, t: 'xp' });
          break;
        }
        case 'throw':
          push(S.threw(l.great), 1.6, l);
          push(l.ok ? S.caught(nameOf(b.foes[0]!)) : S.broke, 1.1);
          if (l.ok && c.box.length && c.box[c.box.length - 1]!.sp === b.foes[0]!.sp && c.team.length === TEAM) push(S.toBox, 1);
          break;
        case 'tonic':
          push(S.tonicUsed(nameOf(c.team[l.idx]!), l.amt), 0.8, l);
          break;
        case 'flee':
          push(l.ok ? S.fled : S.noFlee, 0.9, l);
          break;
        case 'coins':
          push(S.earned(l.amt), 0.9);
          break;
        case 'end':
          if (l.result === 'won') {
            push(S.won, 0.9);
            if (!b.wild) {
              badgeMsg = champion(c) && b.region === REGIONS - 1 ? S.champion : S.badge(S.regions[b.region]!);
              push(badgeMsg, 1.6);
            }
          } else if (l.result === 'lost') push(S.lost, 1.6);
          break;
      }
    }
  };
  const act = (a: Action) => {
    if (!b || queue.length || current) return;
    const lines = turn(b, c, a);
    if (!lines.length) {
      beep(snd(), 150, 60, 'square', 0.03);
      return;
    }
    menu = 'main';
    focus = 0;
    narrate(lines);
    save();
  };
  const play = (m: Msg) => {
    current = m;
    if (m.text) lastText = m.text;
    msgT = 0;
    const l = m.line;
    if (!l || !b) return;
    if (l.t === 'move') {
      anim = { kind: 'lunge', who: l.who, t: 0 };
      const mv = MOVES[l.move]!;
      beep(snd(), 300 + mv.el * 60, 80, mv.kind === 'hit' ? 'square' : 'sine', 0.04);
    } else if (l.t === 'dmg') {
      anim = { kind: 'hit', who: l.who, t: 0 };
      if (l.who === 'me') {
        shown.meHp = l.left;
        haptic(ctx.settings.vibration, 30);
      } else shown.foeHp = l.left;
      const p = l.who === 'me' ? ME : FOE;
      pops.push({ text: `-${l.amt}`, x: p.x, y: p.y - p.s * 2.4, t: time, col: l.eff > 1 ? '#fde047' : '#fff' });
      beep(snd(), l.eff > 1 ? 180 : 120, 90, 'sawtooth', 0.05);
    } else if (l.t === 'heal' || l.t === 'dot') {
      if (l.who === 'me') shown.meHp = l.left;
      else shown.foeHp = l.left;
      if (l.t === 'heal') beep(snd(), 880, 150, 'sine', 0.04);
    } else if (l.t === 'tonic') {
      if (l.idx === shown.meIdx) shown.meHp = l.left;
      beep(snd(), 880, 150, 'sine', 0.04);
    } else if (l.t === 'faint') {
      anim = { kind: 'faint', who: l.who, t: 0 };
      beep(snd(), 300, 400, 'sawtooth', 0.04);
    } else if (l.t === 'send') {
      shown.foeIdx = l.idx;
      shown.foeHp = l.left;
      shown.foe = 1;
      anim = { kind: 'enter', who: 'foe', t: 0 };
    } else if (l.t === 'swap') {
      shown.meIdx = l.idx;
      shown.meHp = l.left;
      shown.me = 1;
      anim = { kind: 'enter', who: 'me', t: 0 };
    } else if (l.t === 'throw') {
      anim = { kind: 'throw', who: 'foe', t: 0, data: (l.ok ? 10 : 0) + l.shakes };
      beep(snd(), 600, 100, 'triangle', 0.04);
    } else if (l.t === 'xp' && m.dur > 1.2) {
      anim = { kind: 'evolve', who: 'me', t: 0 };
      for (let k = 0; k < 6; k++) beep(snd(), 440 * 2 ** (k / 6), 160, 'triangle', 0.04);
    } else if (l.t === 'xp' && m.dur === 0.9) beep(snd(), 1046, 200, 'triangle', 0.04);
  };

  const renderBattle = (g: CanvasRenderingContext2D, bt: Battle) => {
    const [s0, s1, s2] = SCENE[bt.region]!;
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, W, H);
    const sky = g.createLinearGradient(0, 0, 0, 300);
    sky.addColorStop(0, s0);
    sky.addColorStop(1, s1);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, 300);
    const gr = g.createLinearGradient(0, 260, 0, 470);
    gr.addColorStop(0, s2);
    gr.addColorStop(1, s1);
    g.fillStyle = gr;
    g.fillRect(0, 260, W, 210);
    // Distant hills.
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.beginPath();
    g.moveTo(0, 262);
    for (let x = 0; x <= W; x += 30) g.lineTo(x, 250 - Math.sin(x * 0.03 + bt.region) * 16);
    g.lineTo(W, 262);
    g.fill();
    // Platforms.
    for (const p of [FOE, ME]) {
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.beginPath();
      g.ellipse(p.x, p.y, p.s * 2.2, p.s * 0.55, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.15)';
      g.lineWidth = 2;
      g.stroke();
    }
    const foeMon = bt.foes[shown.foeIdx]!;
    const meMon = c.team[shown.meIdx]!;
    const offset = (w: 'me' | 'foe') => {
      if (!anim || anim.who !== w) return { dx: 0, dy: 0, alpha: 1, scale: 1 };
      const k = anim.t;
      const dir = w === 'me' ? 1 : -1;
      if (anim.kind === 'lunge') return { dx: Math.sin(Math.min(1, k / 0.3) * Math.PI) * 26 * dir, dy: -Math.sin(Math.min(1, k / 0.3) * Math.PI) * 10 * dir, alpha: 1, scale: 1 };
      if (anim.kind === 'hit') return { dx: k < 0.4 && !rm() ? Math.sin(k * 60) * 5 : 0, dy: 0, alpha: k < 0.4 && Math.floor(k * 16) % 2 ? 0.3 : 1, scale: 1 };
      if (anim.kind === 'faint') return { dx: 0, dy: Math.min(1, k / 0.6) * 30, alpha: Math.max(0, 1 - k / 0.6), scale: 1 };
      if (anim.kind === 'enter') return { dx: 0, dy: 0, alpha: 1, scale: Math.min(1, 0.2 + k / 0.35) };
      return { dx: 0, dy: 0, alpha: 1, scale: 1 };
    };
    const fainted = (w: 'me' | 'foe') => {
      const m = w === 'me' ? meMon : foeMon;
      const hp = w === 'me' ? shown.meHp : shown.foeHp;
      return hp <= 0 && !(anim && anim.kind === 'faint' && anim.who === w) && m.hp <= 0;
    };
    const caughtAnim = anim?.kind === 'throw';
    for (const w of ['foe', 'me'] as const) {
      if (fainted(w)) continue;
      const m = w === 'me' ? meMon : foeMon;
      const p = w === 'me' ? ME : FOE;
      const o = offset(w);
      if (w === 'foe' && caughtAnim && anim!.t > 0.5) {
        const res = anim!.data ?? 0;
        const ok = res >= 10;
        if (ok || anim!.t < 0.5 + 0.35 * ((res % 10) + 1)) continue;
      }
      const evoFlash = anim?.kind === 'evolve' && w === 'me';
      g.save();
      g.globalAlpha = o.alpha;
      g.translate(p.x + o.dx, p.y + o.dy);
      g.scale(o.scale, o.scale);
      if (evoFlash) {
        const k = anim!.t;
        const showEvo = Math.floor(k * (4 + k * 10)) % 2 === 0 || k > 1.2;
        drawMon(g, m.sp, k > 1.2 ? true : showEvo, 0, 0, p.s, 1, time);
        g.globalAlpha = Math.max(0, 0.8 - k * 0.5);
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(0, -p.s * 1.2, p.s * 1.6, 0, Math.PI * 2);
        g.fill();
      } else drawMon(g, m.sp, evolved(m), 0, 0, p.s, w === 'me' ? 1 : -1, time, blinkAt(w === 'me' ? 1 : 2));
      g.restore();
    }
    // Lantern throw.
    if (caughtAnim && anim) {
      const k = anim.t;
      const res = anim.data ?? 0;
      const tx = FOE.x;
      const ty = FOE.y - 12;
      let lx: number;
      let ly: number;
      let rot = 0;
      if (k < 0.5) {
        const u = k / 0.5;
        lx = 60 + (tx - 60) * u;
        ly = 470 + (ty - 470) * u - Math.sin(u * Math.PI) * 120;
      } else {
        lx = tx;
        ly = ty;
        const shakeN = res % 10;
        const sk = (k - 0.5) / 0.35;
        if (sk < shakeN && !rm()) rot = Math.sin(sk * Math.PI * 2) * 0.4;
      }
      g.save();
      g.translate(lx, ly);
      g.rotate(rot);
      g.fillStyle = '#7c2d12';
      g.fillRect(-7, -12, 14, 3);
      const glow = g.createRadialGradient(0, 0, 1, 0, 0, 14);
      glow.addColorStop(0, '#fef3c7');
      glow.addColorStop(1, res >= 10 && k > 1.5 ? '#facc15' : '#f97316');
      g.fillStyle = glow;
      roundRectPath(g, -8, -9, 16, 18, 6);
      g.fill();
      g.fillStyle = '#7c2d12';
      g.fillRect(-7, 8, 14, 3);
      g.restore();
      if (res >= 10 && k > 1.4)
        for (let s = 0; s < 6; s++) {
          const an = (s / 6) * Math.PI * 2 + time;
          text(g, '✦', tx + Math.cos(an) * 22, ty + Math.sin(an) * 22, '12px system-ui, sans-serif', '#fde047', 'center');
        }
    }
    // Info boxes.
    const box = (x: number, y: number, m: Mon, hp: number, mine: boolean) => {
      g.fillStyle = 'rgba(255,255,255,0.88)';
      roundRectPath(g, x, y, 160, mine ? 50 : 42, 10);
      g.fill();
      text(g, nameOf(m), x + 10, y + 13, '900 12px system-ui, sans-serif', '#0f172a', 'left', 96);
      text(g, S.lv(m.lvl), x + 150, y + 13, '800 10px system-ui, sans-serif', '#334155', 'right');
      g.fillStyle = EL_COL[SPECIES[m.sp]!.el]![0]!;
      g.beginPath();
      g.arc(x + 112, y + 13, 4, 0, Math.PI * 2);
      g.fill();
      hpBar(g, x + 10, y + 25, 140, hp, stats(m).hp);
      if (mine) {
        text(g, `${Math.max(0, Math.round(hp))}/${stats(m).hp}`, x + 150, y + 41, '800 9px system-ui, sans-serif', '#334155', 'right');
        g.fillStyle = '#93c5fd';
        g.fillRect(x + 10, y + 39, 70 * Math.min(1, m.xp / xpNext(m.lvl)), 3);
      }
    };
    box(12, 42, foeMon, shown.foeHp, false);
    box(188, 336, meMon, shown.meHp, true);
    if (!bt.wild) {
      for (let i = 0; i < bt.foes.length; i++) {
        g.fillStyle = i < shown.foeIdx || (i === shown.foeIdx && shown.foeHp <= 0) ? '#64748b' : '#ef4444';
        g.beginPath();
        g.arc(20 + i * 12, 94, 4, 0, Math.PI * 2);
        g.fill();
      }
      text(g, S.wardens[bt.region]!, 82, 94, '800 9px system-ui, sans-serif', '#0f172a', 'left', 120);
    }
    for (const p of pops) {
      const k = time - p.t;
      if (k > 0.9) continue;
      g.globalAlpha = 1 - k / 0.9;
      text(g, p.text, p.x, p.y - k * 30, '900 18px system-ui, sans-serif', p.col, 'center');
      g.globalAlpha = 1;
    }
    // Message box.
    g.fillStyle = 'rgba(15,23,42,0.92)';
    roundRectPath(g, 8, 474, W - 16, 62, 12);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 2;
    g.stroke();
    const msg = current ? current.text || lastText : mustSwap(bt, c) ? S.choosePick : '';
    if (msg) text(g, msg, 22, 505, '800 13px system-ui, sans-serif', '#fff', 'left', W - 44);
    if (current || queue.length) {
      text(g, '▼', W - 26, 524, '900 10px system-ui, sans-serif', `rgba(255,255,255,${0.4 + 0.4 * Math.sin(time * 6)})`, 'center');
      hits.push({ x: 0, y: 0, w: W, h: H, on: advance });
      return;
    }
    // Menus.
    if (bt.over) {
      button(g, 70, 552, W - 140, 46, S.continue, '#16a34a', leaveBattle);
      return;
    }
    if (mustSwap(bt, c) || menu === 'team') {
      c.team.forEach((m, i) => {
        const x = 10 + (i % 2) * 172;
        const y = 546 + Math.floor(i / 2) * 44;
        const ok = m.hp > 0 && i !== bt.me;
        button(g, x, y, 166, 40, `${nameOf(m)} ${S.lv(m.lvl)}`, ok ? '#1e40af' : '#334155', () => act({ t: 'swap', idx: i }), { off: !ok, sub: `${m.hp}/${stats(m).hp}`, font: '800 11px system-ui, sans-serif' });
      });
      if (!mustSwap(bt, c)) button(g, W - 60, 448, 50, 22, '◀', '#475569', () => (menu = 'main'), { font: '800 11px system-ui, sans-serif' });
      return;
    }
    if (menu === 'fight') {
      const ids = movesAt(meMon.sp, meMon.lvl);
      ids.forEach((id, i) => {
        const mv = MOVES[id]!;
        const x = 10 + (i % 2) * 172;
        const y = 546 + Math.floor(i / 2) * 44;
        const sub = mv.kind === 'hit' ? `${S.elements[mv.el]} · ${mv.pow}${mv.acc < 100 ? ` · ${mv.acc}%` : ''}` : `${S.elements[mv.el]} · ${S.moveHint[mv.kind]}${mv.stat ? ' ' + S.stat[mv.stat] : ''}`;
        button(g, x, y, 166, 40, S.moves[id]!, EL_COL[mv.el]![2]!, () => act({ t: 'move', slot: i }), { sub, font: '800 12px system-ui, sans-serif' });
      });
      button(g, W - 60, 448, 50, 22, '◀', '#475569', () => (menu = 'main'), { font: '800 11px system-ui, sans-serif' });
      return;
    }
    if (menu === 'bag') {
      button(g, 10, 546, 112, 84, `🧪 ${S.items.tonic}`, '#0e7490', () => act({ t: 'tonic', idx: bt.me }), { off: c.bag.tonic <= 0, sub: `×${c.bag.tonic}`, font: '800 11px system-ui, sans-serif' });
      button(g, 126, 546, 112, 84, `🏮 ${S.items.lantern}`, '#b45309', () => act({ t: 'throw', great: false }), { off: !bt.wild || c.bag.lantern <= 0, sub: `×${c.bag.lantern}`, font: '800 11px system-ui, sans-serif' });
      button(g, 242, 546, 108, 84, `🏮 ${S.items.great}`, '#a16207', () => act({ t: 'throw', great: true }), { off: !bt.wild || c.bag.great <= 0, sub: `×${c.bag.great}`, font: '800 10px system-ui, sans-serif' });
      button(g, W - 60, 448, 50, 22, '◀', '#475569', () => (menu = 'main'), { font: '800 11px system-ui, sans-serif' });
      return;
    }
    button(g, 10, 546, 166, 40, S.fight, '#b91c1c', () => {
      menu = 'fight';
      focus = 0;
    });
    button(g, 184, 546, 166, 40, S.bag, '#b45309', () => {
      menu = 'bag';
      focus = 0;
    });
    button(g, 10, 590, 166, 40, S.switch, '#1d4ed8', () => {
      menu = 'team';
      focus = 0;
    });
    button(g, 184, 590, 166, 40, S.run, '#475569', () => act({ t: 'flee' }), { off: !bt.wild });
  };

  const advance = () => {
    if (current && msgT < 0.25) return;
    current = null;
  };
  const leaveBattle = () => {
    if (!b) return;
    if (b.over === 'lost') {
      screen = 'camp';
    } else screen = 'world';
    b = null;
    focus = 0;
    save();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'start') renderStart(g);
    else if (screen === 'battle' && b) renderBattle(g, b);
    else if (screen === 'camp') renderCamp(g);
    else renderWorld(g);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), c);
    ctx.onShareText?.(S.share(c.badges, caughtN()));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    if (anim) {
      anim.t += dt * (rm() ? 2 : 1);
      if (anim.t > 2.2) anim = null;
    }
    pops = pops.filter((p) => time - p.t < 1);
    if (screen === 'battle') {
      if (current) {
        msgT += dt;
        if (msgT >= current.dur * (current.text ? 1.4 : 1)) current = null;
      }
      if (!current && queue.length) {
        const m = queue.shift()!;
        play(m);
      }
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
      c = saved && Array.isArray(saved.team) && Array.isArray(saved.caught) && saved.caught.length === SPECIES.length && saved.bag ? saved : newCareer(Date.now() | 0, diff());
    }
    restored.add(k);
    b = null;
    queue = [];
    current = null;
    screen = c.started && c.team.length ? 'world' : 'start';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __wild: () => ({ c, b }) });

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
