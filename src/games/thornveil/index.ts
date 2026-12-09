import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  buyMeta,
  choose,
  createRun,
  MAPS,
  maxHp,
  META_MAX,
  metaCost,
  METAS,
  newMeta,
  RUN_TIME,
  score,
  settle,
  stats,
  step,
  xpNeed,
  type Choice,
  type Ev,
  type Foe,
  type Meta,
  type Run,
  type WeaponId,
} from './logic';

export const W = 360;
export const H = 640;
const META_KEY = 'thornveil:meta';
const THEME = [
  { ground: '#1f3b2c', alt: '#24452f', deco: ['#3f6b3f', '#86efac', '#fef08a'], night: 'rgba(8,12,30,', accent: '#a7f3d0' },
  { ground: '#2b2523', alt: '#332b28', deco: ['#57534e', '#f97316', '#a8a29e'], night: 'rgba(20,6,4,', accent: '#fdba74' },
  { ground: '#c7d7e6', alt: '#b9cbdc', deco: ['#94a3b8', '#e0f2fe', '#60a5fa'], night: 'rgba(6,14,40,', accent: '#bae6fd' },
];
const FOE_COL: Record<Foe['k'], [string, string]> = {
  bat: ['#7c3aed', '#c4b5fd'],
  ghoul: ['#4d7c0f', '#bef264'],
  brute: ['#9f1239', '#fda4af'],
  wisp: ['#0891b2', '#a5f3fc'],
  elite: ['#b91c1c', '#fde047'],
  boss: ['#1e1b4b', '#f43f5e'],
};
const WCOL: Record<WeaponId, string> = { bolt: '#67e8f9', orbit: '#86efac', nova: '#e9d5ff', chain: '#fde047', thorns: '#4ade80', axe: '#fca5a5' };
const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

interface Btn {
  x: number;
  y: number;
  w: number;
  h: number;
  on: () => void;
  off?: boolean;
  draw: (g: CanvasRenderingContext2D, b: Btn, focus: boolean) => void;
}

export default function createThornveil(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const runKey = () => `thornveil:run:${diff()}`;
  let meta: Meta = { ...newMeta(), ...readJSON<Partial<Meta>>(META_KEY, {}) };
  let mapSel = 0;
  let r: Run | null = null;
  const restored = new Set<string>();
  const held = new Set<Direction>();
  let stick: { ax: number; ay: number; x: number; y: number } | null = null;
  let time = 0;
  let shake = 0;
  let redFlash = 0;
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string; s: number }[] = [];
  let nums: { x: number; y: number; v: number; life: number; col: string }[] = [];
  let rings: { x: number; y: number; r: number; life: number; col: string }[] = [];
  let bolts: { pts: [number, number][]; life: number }[] = [];
  let toast: { text: string; col: string; life: number } | null = null;
  let btns: Btn[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let hitSound = 0;
  let disposed = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const saveMeta = () => writeJSON(META_KEY, meta);
  // Runs are saved without their foes and shots: resuming starts on a quiet field with your build intact.
  const saveRun = () => writeJSON(runKey(), r && (r.phase === 'play' || r.phase === 'level') ? { ...r, foes: [], shots: [], drops: [], patches: [], orbitHits: {} } : null);
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(r ? score(r) : 0);
    const st = r ? S.status(fmt(r.t), r.level) : S.maps[mapSel]!;
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  // ---- events ---------------------------------------------------------------

  const handle = (evs: Ev[]) => {
    if (!r) return;
    for (const e of evs) {
      if (e.t === 'hit') {
        if (nums.length < 40) nums.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y, v: e.dmg, life: 0, col: '#fef9c3' });
        if (hitSound <= 0) {
          beep(snd(), 300 + Math.random() * 200, 25, 'square', 0.012);
          hitSound = 0.06;
        }
      } else if (e.t === 'kill') {
        const [c1, c2] = FOE_COL[e.k];
        const n = rm() ? 3 : e.k === 'boss' ? 60 : e.k === 'elite' ? 30 : 7;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2;
          const v = 40 + Math.random() * (e.k === 'boss' ? 240 : 120);
          parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, col: k % 2 ? c1 : c2, s: 2 + Math.random() * 2 });
        }
        if (e.k === 'elite' || e.k === 'boss') {
          shake = 1;
          beep(snd(), 90, 400, 'sawtooth', 0.07);
        }
      } else if (e.t === 'hurt') {
        redFlash = 0.35;
        shake = Math.max(shake, 0.4);
        beep(snd(), 150, 90, 'sawtooth', 0.04);
        haptic(ctx.settings.vibration, 25);
      } else if (e.t === 'pick') {
        if (e.k === 'xp') {
          if (hitSound <= 0) beep(snd(), 1200 + Math.random() * 300, 25, 'sine', 0.015);
        } else if (e.k === 'coin') beep(snd(), 1500, 60, 'triangle', 0.03);
        else if (e.k === 'heal') beep(snd(), 660, 160, 'sine', 0.05);
        else if (e.k === 'chest') {
          for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 3), 120, 'triangle', 0.05);
          say(S.chest, '#fde047');
        }
      } else if (e.t === 'level') {
        beep(snd(), 880, 120, 'triangle', 0.05);
        beep(snd(), 1320, 160, 'triangle', 0.04);
        haptic(ctx.settings.vibration, 20);
        focus = 0;
      } else if (e.t === 'fire') {
        if (e.w === 'nova') rings.push({ x: e.x, y: e.y, r: e.tx ?? 80, life: 0, col: WCOL.nova });
        else if (e.w === 'chain' && e.pts) {
          bolts.push({ pts: e.pts, life: 0 });
          beep(snd(), 1800, 50, 'sawtooth', 0.015);
        }
      } else if (e.t === 'elite') {
        say(S.elite, '#fca5a5');
        beep(snd(), 110, 500, 'square', 0.04);
      } else if (e.t === 'boss') {
        say(S.boss, '#f43f5e');
        shake = 1.2;
        for (let k = 0; k < 3; k++) beep(snd(), 80 - k * 10, 500, 'sawtooth', 0.06);
      } else if (e.t === 'revive') {
        say(S.revive, '#a7f3d0');
        rings.push({ x: r.x, y: r.y, r: 160, life: 0, col: '#a7f3d0' });
      } else if (e.t === 'won' || e.t === 'dead') endRun();
    }
  };

  // ---- drawing ----------------------------------------------------------------

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };

  const hash = (a: number, b: number) => {
    let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };

  const ground = (g: CanvasRenderingContext2D, map: number, cx: number, cy: number) => {
    const th = THEME[map]!;
    g.fillStyle = th.ground;
    g.fillRect(-20, -20, W + 40, H + 40);
    const T = 64;
    const x0 = Math.floor(cx / T) - 1;
    const y0 = Math.floor(cy / T) - 1;
    for (let ty = y0; ty <= y0 + Math.ceil(H / T) + 2; ty++)
      for (let tx = x0; tx <= x0 + Math.ceil(W / T) + 2; tx++) {
        const h = hash(tx, ty);
        const sx = tx * T - cx;
        const sy = ty * T - cy;
        if (h % 3 === 0) {
          g.fillStyle = th.alt;
          g.beginPath();
          g.ellipse(sx + 32, sy + 32, 34, 24, (h % 7) * 0.4, 0, Math.PI * 2);
          g.fill();
        }
        const kind = (h >>> 4) % 10;
        const dx = sx + ((h >>> 8) % 48) + 8;
        const dy = sy + ((h >>> 14) % 48) + 8;
        if (kind < 3) {
          // Tufts of grass / ash / frost.
          g.strokeStyle = th.deco[0]!;
          g.lineWidth = 1.5;
          g.beginPath();
          for (let i = -1; i <= 1; i++) {
            g.moveTo(dx + i * 3, dy);
            g.lineTo(dx + i * 4, dy - 6 - (i === 0 ? 3 : 0));
          }
          g.stroke();
        } else if (kind === 3) {
          g.fillStyle = th.deco[1]!;
          g.beginPath();
          g.arc(dx, dy, map === 1 ? 1.5 : 2, 0, Math.PI * 2);
          g.fill();
        } else if (kind === 4) {
          g.fillStyle = th.deco[2]!;
          g.beginPath();
          g.ellipse(dx, dy, 6, 4, 0, 0, Math.PI * 2);
          g.fill();
        } else if (kind === 5 && h % 5 === 0) {
          // Gravestone, broken pillar, or ice shard.
          g.fillStyle = map === 2 ? '#e0f2fe' : '#78716c';
          if (map === 2) {
            g.beginPath();
            g.moveTo(dx - 5, dy + 4);
            g.lineTo(dx, dy - 14);
            g.lineTo(dx + 5, dy + 4);
            g.fill();
          } else {
            roundRectPath(g, dx - 6, dy - 12, 12, 16, map === 0 ? 6 : 1);
            g.fill();
            g.fillStyle = 'rgba(0,0,0,0.25)';
            g.fillRect(dx - 6, dy + 2, 12, 3);
          }
        }
      }
  };

  const drawFoe = (g: CanvasRenderingContext2D, f: Foe, x: number, y: number) => {
    const [body, eye] = FOE_COL[f.k];
    const fl = f.flash > 0;
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.ellipse(x, y + f.r * 0.9, f.r * 0.9, f.r * 0.3, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = fl ? '#fff' : body;
    if (f.k === 'bat') {
      const flap = Math.sin(time * 18 + f.id) * 6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 12, y - 4 - flap);
      g.lineTo(x - 6, y + 2);
      g.lineTo(x, y + 1);
      g.lineTo(x + 6, y + 2);
      g.lineTo(x + 12, y - 4 - flap);
      g.closePath();
      g.fill();
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    } else if (f.k === 'wisp') {
      const fg = g.createRadialGradient(x, y, 1, x, y, 14);
      fg.addColorStop(0, fl ? '#fff' : '#cffafe');
      fg.addColorStop(0.5, body);
      fg.addColorStop(1, 'rgba(8,145,178,0)');
      g.fillStyle = fg;
      g.beginPath();
      g.moveTo(x - 9, y + 4);
      g.quadraticCurveTo(x - 8, y - 10, x + Math.sin(time * 6 + f.id) * 3, y - 18);
      g.quadraticCurveTo(x + 8, y - 10, x + 9, y + 4);
      g.arc(x, y + 4, 9, 0, Math.PI);
      g.fill();
    } else {
      const bob = Math.abs(Math.sin(time * 8 + f.id)) * (f.r * 0.12);
      g.beginPath();
      g.ellipse(x, y - bob, f.r, f.r * 1.05, 0, 0, Math.PI * 2);
      g.fill();
      if (f.k === 'brute' || f.k === 'elite' || f.k === 'boss') {
        g.fillStyle = fl ? '#fff' : f.k === 'boss' ? '#4c1d95' : '#e5e7eb';
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(x + s * f.r * 0.5, y - f.r * 0.8 - bob);
          g.lineTo(x + s * f.r * 0.9, y - f.r * 1.5 - bob);
          g.lineTo(x + s * f.r * 0.2, y - f.r * 0.95 - bob);
          g.fill();
        }
      }
      if (f.k === 'elite') {
        g.strokeStyle = '#fde047';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(x, y - bob, f.r + 2, f.r * 1.05 + 2, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    if (f.k !== 'bat' && f.k !== 'wisp') {
      g.fillStyle = eye;
      const e = f.r * 0.32;
      g.fillRect(x - e - 1.5, y - f.r * 0.25, 3, 3);
      g.fillRect(x + e - 1.5, y - f.r * 0.25, 3, 3);
    } else if (f.k === 'bat') {
      g.fillStyle = eye;
      g.fillRect(x - 2.5, y - 1.5, 2, 2);
      g.fillRect(x + 0.5, y - 1.5, 2, 2);
    }
    if ((f.k === 'elite' || f.k === 'brute') && f.hp < f.max) {
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(x - f.r, y - f.r * 1.6, f.r * 2, 3);
      g.fillStyle = '#f43f5e';
      g.fillRect(x - f.r, y - f.r * 1.6, f.r * 2 * (f.hp / f.max), 3);
    }
  };

  const drawHero = (g: CanvasRenderingContext2D, x: number, y: number, run: Run) => {
    const moving = held.size > 0 || !!stick;
    const bob = moving ? Math.abs(Math.sin(time * 10)) * 2 : Math.sin(time * 2) * 0.8;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(x, y + 11, 9, 3.5, 0, 0, Math.PI * 2);
    g.fill();
    if (run.ifr > 0 && Math.floor(time * 16) % 2) g.globalAlpha = 0.5;
    // Cloak.
    g.fillStyle = '#4338ca';
    g.beginPath();
    g.moveTo(x - 9, y + 10);
    g.quadraticCurveTo(x - 8, y - 6 - bob, x, y - 9 - bob);
    g.quadraticCurveTo(x + 8, y - 6 - bob, x + 9, y + 10);
    g.closePath();
    g.fill();
    // Hood and face.
    g.fillStyle = '#312e81';
    g.beginPath();
    g.arc(x, y - 9 - bob, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fde68a';
    g.beginPath();
    g.arc(x + run.face * 2, y - 8 - bob, 3.6, 0, Math.PI * 2);
    g.fill();
    // Lantern.
    const lx = x + run.face * 11;
    const ly = y - 1 - bob;
    g.strokeStyle = '#a16207';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + run.face * 6, y - 3 - bob);
    g.lineTo(lx, ly - 4);
    g.stroke();
    g.fillStyle = '#fef08a';
    g.fillRect(lx - 2.5, ly - 3, 5, 6);
    g.globalAlpha = 1;
    return [lx, ly] as const;
  };

  const layoutMenu = () => {
    btns = [];
    for (let i = 0; i < MAPS; i++) {
      const open = i < meta.unlocked;
      btns.push({
        x: 14 + i * 112,
        y: 120,
        w: 108,
        h: 92,
        off: !open,
        on: () => {
          mapSel = i;
          beep(snd(), 660, 40, 'triangle', 0.03);
        },
        draw: (g, b, f) => {
          const th = THEME[i]!;
          g.fillStyle = th.ground;
          roundRectPath(g, b.x, b.y, b.w, b.h, 12);
          g.fill();
          g.strokeStyle = f ? '#fff' : mapSel === i ? th.accent : 'rgba(255,255,255,0.15)';
          g.lineWidth = mapSel === i || f ? 3 : 1;
          g.stroke();
          text(g, S.maps[i]!, b.x + b.w / 2, b.y + 22, '800 12px system-ui, sans-serif', i === 2 ? '#0f172a' : '#f8fafc', 'center', b.w - 10);
          if (!open) {
            text(g, '🔒', b.x + b.w / 2, b.y + 52, '22px system-ui, sans-serif', '#fff', 'center');
            return;
          }
          const sub = i === 2 ? '#334155' : '#cbd5e1';
          text(g, S.best(meta.best[i] ?? 0), b.x + b.w / 2, b.y + 50, '700 10px system-ui, sans-serif', sub, 'center', b.w - 10);
          text(g, S.won(meta.wins[i] ?? 0), b.x + b.w / 2, b.y + 68, '800 10px system-ui, sans-serif', i === 2 ? '#a16207' : '#fde047', 'center', b.w - 10);
        },
      });
    }
    METAS.forEach((id, i) => {
      const lv = meta.ups[id];
      const maxed = lv >= META_MAX[id];
      const cost = metaCost(meta, id);
      btns.push({
        x: 14,
        y: 262 + i * 50,
        w: W - 28,
        h: 44,
        off: maxed || meta.coins < cost,
        on: () => {
          if (buyMeta(meta, id)) {
            saveMeta();
            beep(snd(), 990, 90, 'triangle', 0.05);
            haptic(ctx.settings.vibration, 15);
          }
        },
        draw: (g, b, f) => {
          g.fillStyle = 'rgba(15,23,42,0.9)';
          roundRectPath(g, b.x, b.y, b.w, b.h, 10);
          g.fill();
          g.strokeStyle = f ? '#fff' : 'rgba(167,243,208,0.25)';
          g.lineWidth = f ? 3 : 1;
          g.stroke();
          const [name, desc] = S.metas[id]!;
          text(g, `${name} ${'●'.repeat(lv)}${'○'.repeat(META_MAX[id] - lv)}`, b.x + 12, b.y + 15, '800 13px system-ui, sans-serif', '#f8fafc', 'left', b.w - 90);
          text(g, desc, b.x + 12, b.y + 31, '600 10px system-ui, sans-serif', '#94a3b8', 'left', b.w - 90);
          text(g, maxed ? S.max : `${cost}`, b.x + b.w - 12, b.y + b.h / 2, '900 14px system-ui, sans-serif', maxed ? '#a7f3d0' : meta.coins < cost ? '#64748b' : '#fde047', 'right');
        },
      });
    });
    btns.push({
      x: 40,
      y: 572,
      w: W - 80,
      h: 52,
      on: () => beginRun(),
      draw: (g, b, f) => {
        g.fillStyle = '#4338ca';
        roundRectPath(g, b.x, b.y, b.w, b.h, 14);
        g.fill();
        g.strokeStyle = f ? '#fff' : '#a5b4fc';
        g.lineWidth = f ? 3 : 1.5;
        g.stroke();
        text(g, S.begin, b.x + b.w / 2, b.y + b.h / 2, '900 17px system-ui, sans-serif', '#fff', 'center', b.w - 12);
      },
    });
  };

  const choiceInfo = (run: Run, c: Choice): [string, string, string, string] => {
    if (c.t === 'weapon') {
      const lv = run.weapons[c.id] ?? 0;
      const [n, d] = S.weapons[c.id]!;
      return [n, d, lv ? S.lv(lv + 1) : S.newItem, WCOL[c.id]];
    }
    if (c.t === 'passive') {
      const lv = run.passives[c.id] ?? 0;
      const [n, d] = S.passives[c.id]!;
      return [n, d, lv ? S.lv(lv + 1) : S.newItem, '#c4b5fd'];
    }
    if (c.t === 'heal') return [S.heal[0], S.heal[1], '', '#f87171'];
    return [S.coins15[0], S.coins15[1], '', '#fde047'];
  };

  const layoutLevel = (run: Run) => {
    btns = run.choices.map((c, i) => ({
      x: 24,
      y: 190 + i * 104,
      w: W - 48,
      h: 92,
      on: () => {
        if (choose(run, i)) {
          beep(snd(), 1046, 100, 'triangle', 0.05);
          focus = 0;
          saveRun();
        }
      },
      draw: (g: CanvasRenderingContext2D, b: Btn, f: boolean) => {
        const [name, desc, tag, col] = choiceInfo(run, c);
        g.fillStyle = 'rgba(15,23,42,0.95)';
        roundRectPath(g, b.x, b.y, b.w, b.h, 14);
        g.fill();
        g.strokeStyle = f ? '#fff' : col;
        g.lineWidth = f ? 3 : 2;
        g.stroke();
        g.fillStyle = col;
        g.beginPath();
        g.arc(b.x + 40, b.y + b.h / 2, 22, 0, Math.PI * 2);
        g.fill();
        icon(g, c, b.x + 40, b.y + b.h / 2);
        text(g, name, b.x + 76, b.y + 32, '900 16px system-ui, sans-serif', '#f8fafc', 'left', b.w - 150);
        text(g, desc, b.x + 76, b.y + 58, '600 12px system-ui, sans-serif', '#cbd5e1', 'left', b.w - 90);
        if (tag) text(g, tag, b.x + b.w - 14, b.y + 32, '900 12px system-ui, sans-serif', tag === S.newItem ? '#fde047' : '#a7f3d0', 'right');
      },
    }));
  };

  const icon = (g: CanvasRenderingContext2D, c: Choice, x: number, y: number) => {
    g.fillStyle = '#0f172a';
    g.strokeStyle = '#0f172a';
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    const id = c.t === 'weapon' || c.t === 'passive' ? c.id : c.t;
    g.beginPath();
    switch (id) {
      case 'bolt':
        g.arc(x + 4, y - 4, 6, 0, Math.PI * 2);
        g.fill();
        g.moveTo(x - 10, y + 10);
        g.lineTo(x, y);
        g.stroke();
        break;
      case 'orbit':
        g.arc(x, y, 11, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.arc(x + 11, y, 3.5, 0, Math.PI * 2);
        g.arc(x - 11, y, 3.5, 0, Math.PI * 2);
        g.fill();
        break;
      case 'nova':
        g.arc(x, y, 5, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(x, y, 12, 0, Math.PI * 2);
        g.stroke();
        break;
      case 'chain':
        g.moveTo(x - 4, y - 12);
        g.lineTo(x - 8, y + 1);
        g.lineTo(x + 4, y - 1);
        g.lineTo(x, y + 12);
        g.stroke();
        break;
      case 'thorns':
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
        }
        g.stroke();
        break;
      case 'axe':
        g.moveTo(x - 8, y + 10);
        g.lineTo(x + 6, y - 8);
        g.stroke();
        g.beginPath();
        g.arc(x + 4, y - 6, 7, -Math.PI * 0.9, Math.PI * 0.1);
        g.fill();
        break;
      case 'might':
        g.moveTo(x, y - 12);
        g.lineTo(x, y + 8);
        g.moveTo(x - 7, y + 4);
        g.lineTo(x + 7, y + 4);
        g.stroke();
        break;
      case 'haste':
        g.arc(x, y, 11, 0, Math.PI * 2);
        g.moveTo(x, y);
        g.lineTo(x, y - 8);
        g.moveTo(x, y);
        g.lineTo(x + 6, y + 2);
        g.stroke();
        break;
      case 'swift':
        g.moveTo(x - 10, y + 6);
        g.lineTo(x + 2, y + 6);
        g.lineTo(x + 2, y - 8);
        g.moveTo(x - 10, y - 2);
        g.lineTo(x - 2, y - 2);
        g.stroke();
        break;
      case 'vigor':
      case 'heal':
        g.moveTo(x, y + 10);
        g.bezierCurveTo(x - 16, y - 2, x - 6, y - 14, x, y - 5);
        g.bezierCurveTo(x + 6, y - 14, x + 16, y - 2, x, y + 10);
        g.fill();
        break;
      case 'magnet':
        g.arc(x, y, 9, Math.PI, 0);
        g.moveTo(x - 9, y);
        g.lineTo(x - 9, y + 8);
        g.moveTo(x + 9, y);
        g.lineTo(x + 9, y + 8);
        g.stroke();
        break;
      case 'armor':
        g.moveTo(x - 10, y - 10);
        g.lineTo(x + 10, y - 10);
        g.lineTo(x + 8, y + 4);
        g.lineTo(x, y + 12);
        g.lineTo(x - 8, y + 4);
        g.closePath();
        g.fill();
        break;
      default:
        g.arc(x, y, 9, 0, Math.PI * 2);
        g.fill();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    if (!r) {
      layoutMenu();
      ground(g, mapSel, time * 8, time * 4);
      g.fillStyle = 'rgba(2,6,23,0.6)';
      g.fillRect(0, 0, W, H);
      text(g, 'Thornveil', W / 2, 50, '900 34px Georgia, serif', THEME[mapSel]!.accent, 'center');
      text(g, S.coins(meta.coins), W / 2, 88, '800 15px system-ui, sans-serif', '#fde047', 'center');
      text(g, S.shop, W / 2, 242, '900 15px system-ui, sans-serif', '#e2e8f0', 'center');
      if (mapSel >= meta.unlocked) text(g, S.locked, W / 2, 226, '600 11px system-ui, sans-serif', '#94a3b8', 'center');
      btns.forEach((b, i) => b.draw(g, b, kb && i === focus));
      return;
    }
    const run = r;
    const cx = run.x - W / 2;
    const cy = run.y - H / 2;
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 8);
    ground(g, run.map, cx, cy);
    // Thorn patches.
    for (const p of run.patches) {
      g.globalAlpha = Math.min(1, p.life);
      g.strokeStyle = '#4ade80';
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + p.x;
        g.moveTo(p.x - cx + Math.cos(a) * p.r * 0.3, p.y - cy + Math.sin(a) * p.r * 0.3);
        g.lineTo(p.x - cx + Math.cos(a) * p.r, p.y - cy + Math.sin(a) * p.r);
      }
      g.stroke();
      g.fillStyle = 'rgba(34,197,94,0.15)';
      g.beginPath();
      g.arc(p.x - cx, p.y - cy, p.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // Drops.
    for (const d of run.drops) {
      const x = d.x - cx;
      const y = d.y - cy;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      if (d.k === 'xp') {
        const big = d.v >= 10;
        g.fillStyle = big ? '#f472b6' : d.v >= 3 ? '#a78bfa' : '#38bdf8';
        const s = big ? 6 : d.v >= 3 ? 4.5 : 3.5;
        g.beginPath();
        g.moveTo(x, y - s);
        g.lineTo(x + s * 0.7, y);
        g.lineTo(x, y + s);
        g.lineTo(x - s * 0.7, y);
        g.closePath();
        g.fill();
      } else if (d.k === 'coin') {
        g.fillStyle = '#facc15';
        g.beginPath();
        g.ellipse(x, y, 4.5 * Math.abs(Math.cos(time * 4 + d.x)) + 1, 4.5, 0, 0, Math.PI * 2);
        g.fill();
      } else if (d.k === 'heal') {
        g.fillStyle = '#f87171';
        g.beginPath();
        g.moveTo(x, y + 6);
        g.bezierCurveTo(x - 10, y - 1, x - 4, y - 9, x, y - 3);
        g.bezierCurveTo(x + 4, y - 9, x + 10, y - 1, x, y + 6);
        g.fill();
      } else {
        const glow = g.createRadialGradient(x, y, 2, x, y, 26);
        glow.addColorStop(0, 'rgba(253,224,71,0.6)');
        glow.addColorStop(1, 'rgba(253,224,71,0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(x, y, 26, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#92400e';
        roundRectPath(g, x - 10, y - 6, 20, 13, 3);
        g.fill();
        g.fillStyle = '#facc15';
        g.fillRect(x - 10, y - 2, 20, 3);
        g.fillRect(x - 2, y - 4, 4, 6);
      }
    }
    // Foes, sorted by y for depth.
    const vis = run.foes.filter((f) => f.x - cx > -50 && f.x - cx < W + 50 && f.y - cy > -60 && f.y - cy < H + 60).sort((a, b) => a.y - b.y);
    for (const f of vis) drawFoe(g, f, f.x - cx, f.y - cy);
    const hx = W / 2;
    const hy = H / 2;
    const [lx, ly] = drawHero(g, hx, hy, run);
    // Orbiting thorns.
    const olv = run.weapons.orbit;
    if (olv) {
      const st = stats('orbit', olv);
      for (let i = 0; i < st.n; i++) {
        const a = run.orbitA + (i * Math.PI * 2) / st.n;
        const ox = hx + Math.cos(a) * st.r;
        const oy = hy + Math.sin(a) * st.r;
        g.save();
        g.translate(ox, oy);
        g.rotate(a * 3);
        g.fillStyle = '#86efac';
        g.beginPath();
        for (let k = 0; k < 4; k++) {
          const b = (k / 4) * Math.PI * 2;
          g.lineTo(Math.cos(b) * 9, Math.sin(b) * 9);
          g.lineTo(Math.cos(b + 0.78) * 3, Math.sin(b + 0.78) * 3);
        }
        g.fill();
        g.restore();
      }
    }
    // Shots.
    for (const s of run.shots) {
      const x = s.x - cx;
      const y = s.y - cy;
      if (s.w === 'axe') {
        g.save();
        g.translate(x, y);
        g.rotate(time * 14);
        g.fillStyle = '#e5e7eb';
        g.beginPath();
        g.arc(5, 0, 7, -1.2, 1.2);
        g.fill();
        g.strokeStyle = '#92400e';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-9, 0);
        g.lineTo(5, 0);
        g.stroke();
        g.restore();
      } else {
        const col = s.w === 'enemy' ? '#e879f9' : '#67e8f9';
        g.strokeStyle = s.w === 'enemy' ? 'rgba(232,121,249,0.4)' : 'rgba(103,232,249,0.4)';
        g.lineWidth = s.r * 1.4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - s.vx * 0.04, y - s.vy * 0.04);
        g.stroke();
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, s.r, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Night: a lantern pool of light.
    const th = THEME[run.map]!;
    const lg = g.createRadialGradient(lx, ly, 30, hx, hy, 300);
    lg.addColorStop(0, `${th.night}0)`);
    lg.addColorStop(0.6, `${th.night}0.35)`);
    lg.addColorStop(1, `${th.night}0.8)`);
    g.fillStyle = lg;
    g.fillRect(-20, -20, W + 40, H + 40);
    g.globalCompositeOperation = 'lighter';
    const lantern = g.createRadialGradient(lx, ly, 0, lx, ly, 60);
    lantern.addColorStop(0, 'rgba(254,240,138,0.35)');
    lantern.addColorStop(1, 'rgba(254,240,138,0)');
    g.fillStyle = lantern;
    g.beginPath();
    g.arc(lx, ly, 60, 0, Math.PI * 2);
    g.fill();
    for (const rg of rings) {
      const k = rg.life / 0.4;
      g.strokeStyle = rg.col;
      g.globalAlpha = Math.max(0, 1 - k);
      g.lineWidth = 6 * (1 - k) + 1;
      g.beginPath();
      g.arc(rg.x - cx, rg.y - cy, rg.r * (0.3 + 0.7 * k), 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (const b of bolts) {
      g.strokeStyle = `rgba(253,224,71,${1 - b.life / 0.2})`;
      g.lineWidth = 2.5;
      g.beginPath();
      b.pts.forEach(([px, py], i) => {
        const jx = i ? (Math.random() - 0.5) * 8 : 0;
        const jy = i ? (Math.random() - 0.5) * 8 : 0;
        if (i === 0) g.moveTo(px - cx, py - cy);
        else {
          const [qx, qy] = b.pts[i - 1]!;
          g.lineTo((px + qx) / 2 - cx + jx, (py + qy) / 2 - cy + jy);
          g.lineTo(px - cx, py - cy);
        }
      });
      g.stroke();
    }
    for (const p of parts) {
      g.globalAlpha = Math.max(0, 1 - p.life / 0.6);
      g.fillStyle = p.col;
      g.fillRect(p.x - cx - p.s / 2, p.y - cy - p.s / 2, p.s, p.s);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (const n of nums) {
      g.globalAlpha = Math.max(0, 1 - n.life / 0.7);
      text(g, `${n.v}`, n.x - cx, n.y - cy - n.life * 30, '800 11px system-ui, sans-serif', n.col, 'center');
    }
    g.globalAlpha = 1;
    // Hero HP under the hero.
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(hx - 16, hy + 16, 32, 4);
    g.fillStyle = run.hp / maxHp(run) < 0.3 ? '#ef4444' : '#4ade80';
    g.fillRect(hx - 16, hy + 16, 32 * Math.max(0, run.hp / maxHp(run)), 4);
    if (redFlash > 0) {
      g.fillStyle = `rgba(220,38,38,${redFlash * 0.4})`;
      g.fillRect(-20, -20, W + 40, H + 40);
    }
    g.restore();
    if (stick && run.phase === 'play') {
      g.strokeStyle = 'rgba(255,255,255,0.3)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(stick.ax, stick.ay, 40, 0, Math.PI * 2);
      g.stroke();
      const dx = stick.x - stick.ax;
      const dy = stick.y - stick.ay;
      const d = Math.min(40, Math.hypot(dx, dy)) / (Math.hypot(dx, dy) || 1);
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.beginPath();
      g.arc(stick.ax + dx * d, stick.ay + dy * d, 16, 0, Math.PI * 2);
      g.fill();
    }
    // HUD: xp bar, timer, kills, coins, boss bar.
    g.fillStyle = 'rgba(2,6,23,0.7)';
    g.fillRect(0, 0, W, 44);
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, W, 8);
    g.fillStyle = '#38bdf8';
    g.fillRect(0, 0, W * Math.min(1, run.xp / xpNeed(run.level)), 8);
    text(g, S.lv(run.level), 10, 26, '900 13px system-ui, sans-serif', '#bae6fd', 'left');
    const remain = Math.max(0, RUN_TIME - run.t);
    text(g, run.boss ? '☾' : fmt(remain), W / 2, 26, '900 18px system-ui, sans-serif', remain < 30 && !run.boss ? '#fca5a5' : '#f8fafc', 'center');
    text(g, `☠ ${run.kills}  ● ${run.coins}`, W - 10, 26, '800 12px system-ui, sans-serif', '#fde68a', 'right');
    const boss = run.foes.find((f) => f.k === 'boss');
    if (boss) {
      g.fillStyle = 'rgba(0,0,0,0.6)';
      roundRectPath(g, 30, 52, W - 60, 10, 5);
      g.fill();
      g.fillStyle = '#f43f5e';
      roundRectPath(g, 30, 52, Math.max(10, (W - 60) * (boss.hp / boss.max)), 10, 5);
      g.fill();
    }
    // Weapon icons along the bottom.
    let ix = 10;
    for (const [w, lv] of Object.entries(run.weapons)) {
      g.fillStyle = 'rgba(2,6,23,0.6)';
      roundRectPath(g, ix, H - 34, 28, 26, 6);
      g.fill();
      g.fillStyle = WCOL[w as WeaponId];
      g.beginPath();
      g.arc(ix + 14, H - 23, 7, 0, Math.PI * 2);
      g.fill();
      text(g, `${lv}`, ix + 14, H - 12, '800 8px system-ui, sans-serif', '#fff', 'center');
      ix += 32;
    }
    if (toast) {
      g.globalAlpha = Math.min(1, 3 - toast.life);
      text(g, toast.text, W / 2, 90, '900 16px system-ui, sans-serif', toast.col, 'center', W - 20);
      g.globalAlpha = 1;
    }
    if (run.t < 6 && run.level === 1 && run.kills < 5) text(g, S.hint, W / 2, H - 60, '700 11px system-ui, sans-serif', '#e2e8f0', 'center', W - 24);
    if (run.phase === 'level') {
      layoutLevel(run);
      g.fillStyle = 'rgba(2,6,23,0.7)';
      g.fillRect(0, 0, W, H);
      text(g, S.levelUp, W / 2, 150, '900 20px system-ui, sans-serif', '#fde047', 'center', W - 20);
      btns.forEach((b, i) => b.draw(g, b, kb && i === focus));
    } else if (run.phase === 'won' || run.phase === 'dead') {
      btns = [];
      g.fillStyle = 'rgba(2,6,23,0.75)';
      g.fillRect(0, 0, W, H);
      text(g, run.phase === 'won' ? S.dawn : S.fallen, W / 2, 300, '900 24px system-ui, sans-serif', run.phase === 'won' ? '#fde047' : '#fca5a5', 'center', W - 24);
    } else btns = [];
  };

  // ---- flow --------------------------------------------------------------------

  const beginRun = () => {
    if (mapSel >= meta.unlocked) return;
    r = createRun(Date.now() | 0, diff(), mapSel, meta);
    parts = [];
    nums = [];
    rings = [];
    bolts = [];
    toast = null;
    focus = 0;
    beep(snd(), 220, 300, 'sine', 0.05);
    saveRun();
  };

  const endRun = () => {
    if (!r || ended) return;
    ended = true;
    const run = r;
    settle(meta, run);
    saveMeta();
    writeJSON(runKey(), null);
    if (run.phase === 'won') for (let k = 0; k < 5; k++) beep(snd(), 523 * 2 ** (k / 4), 200, 'triangle', 0.05);
    else beep(snd(), 110, 800, 'sawtooth', 0.06);
    haptic(ctx.settings.vibration, [60, 40, 90]);
    ctx.onShareText?.(S.share(S.maps[run.map]!, run.phase === 'won', fmt(run.t), run.kills, score(run)));
    ctx.onScore(score(run));
    // Let the final frame breathe before the results overlay.
    setTimeout(() => {
      if (disposed) return;
      loop.stop();
      render();
      ctx.onGameOver(score(run));
    }, 900);
    status();
  };

  const update = (dt: number) => {
    time += dt;
    shake = Math.max(0, shake - dt * 2.5);
    redFlash = Math.max(0, redFlash - dt * 1.5);
    hitSound -= dt;
    if (r && r.phase === 'play') {
      let ix = 0;
      let iy = 0;
      if (held.has('left')) ix -= 1;
      if (held.has('right')) ix += 1;
      if (held.has('up')) iy -= 1;
      if (held.has('down')) iy += 1;
      if (stick) {
        const dx = stick.x - stick.ax;
        const dy = stick.y - stick.ay;
        const d = Math.hypot(dx, dy);
        if (d > 5) {
          const m = Math.min(1, d / 40);
          ix = (dx / d) * m;
          iy = (dy / d) * m;
        }
      }
      handle(step(r, Math.min(dt, 1 / 30), ix, iy));
    }
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    parts = parts.filter((p) => p.life < 0.6);
    for (const n of nums) n.life += dt;
    nums = nums.filter((n) => n.life < 0.7);
    for (const rg of rings) rg.life += dt;
    rings = rings.filter((rg) => rg.life < 0.4);
    for (const b of bolts) b.life += dt;
    bolts = bolts.filter((b) => b.life < 0.2);
    if (toast) {
      toast.life += dt;
      if (toast.life > 3) toast = null;
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    meta = { ...newMeta(), ...readJSON<Partial<Meta>>(META_KEY, {}) };
    meta.ups = { ...newMeta().ups, ...meta.ups };
    mapSel = Math.min(mapSel, meta.unlocked - 1);
    const k = runKey();
    const saved = restored.has(k) ? null : readJSON<Run | null>(k, null);
    restored.add(k);
    r = saved && typeof saved.t === 'number' && (saved.phase === 'play' || saved.phase === 'level') ? saved : null;
    if (!saved) writeJSON(k, null);
    parts = [];
    nums = [];
    rings = [];
    bolts = [];
    toast = null;
    stick = null;
    held.clear();
    ended = false;
    focus = r ? 0 : MAPS + METAS.length;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __thorn: () => ({ r, meta }) });

  const hit = (x: number, y: number) => btns.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      stick = null;
      saveRun();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          const i = hit(a.x, a.y);
          if (i >= 0) {
            if (!btns[i]!.off) btns[i]!.on();
            return;
          }
          if (r && r.phase === 'play') stick = { ax: a.x, ay: a.y, x: a.x, y: a.y };
        } else if (a.phase === 'move' && stick) {
          stick.x = a.x;
          stick.y = a.y;
        } else if (a.phase === 'up') stick = null;
        return;
      }
      if (r && r.phase === 'play') {
        if (a.type === 'direction') {
          if (a.pressed) held.add(a.dir);
          else held.delete(a.dir);
        }
        return;
      }
      if (r && r.phase === 'level' && a.type === 'digit' && a.value >= 1 && a.value <= 3) {
        btns[a.value - 1]?.on();
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        kb = true;
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? btns.length - 1 : 1)) % Math.max(1, btns.length);
      } else if (a.type === 'primary') {
        const b = btns[Math.min(focus, btns.length - 1)];
        if (b && !b.off) b.on();
      }
    },
    dispose: () => {
      disposed = true;
      loop.stop();
      saveRun();
    },
  };
}
