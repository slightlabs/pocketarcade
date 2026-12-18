import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { createRng } from '../shared/math';
import { toDifficulty } from '../shared/difficulty';
import { pickStrings } from '../shared/i18n';
import { LEVELS } from './levels';
import {
  BITE_T,
  chomp,
  createDinoState,
  pressJump,
  releaseJump,
  ROWS,
  SPIN_T,
  stepDino,
  tileAt,
  TILE,
  VIEW_H,
  VIEW_W,
  type Creature,
  type DinoState,
} from './logic';
import { STRINGS } from './strings';

/** Per world: sky top, sky bottom, far layer, near layer, ground, ground top, block. */
interface Theme {
  sky: [string, string];
  far: string;
  near: string;
  ground: string;
  speck: string;
  top: string;
  topLight: string;
  block: [string, string, string];
}
const THEMES: Theme[] = [
  // Fern Forest
  { sky: ['#123a3a', '#2f7a5c'], far: '#1d5546', near: '#15423a', ground: '#5b3a24', speck: '#6e4a2f', top: '#22c55e', topLight: '#86efac', block: ['#78716c', '#a8a29e', '#57534e'] },
  // Crumble Cliffs
  { sky: ['#3b1d4a', '#d9774a'], far: '#7a3f52', near: '#5a2c45', ground: '#8a5a3c', speck: '#a06c48', top: '#d6a35c', topLight: '#f2cf8c', block: ['#9a6a48', '#c08a5e', '#6e4630'] },
  // Fierce Forest
  { sky: ['#1a0608', '#6b1a12'], far: '#3a0d0c', near: '#240707', ground: '#2a1d1d', speck: '#3a2626', top: '#f97316', topLight: '#fdba74', block: ['#44302e', '#5c4440', '#2c1e1d'] },
  // Star Swirl (space)
  { sky: ['#03040f', '#141a3d'], far: '#2a2f55', near: '#1d2245', ground: '#4b5068', speck: '#3a3e54', top: '#a5adc8', topLight: '#dfe4f5', block: ['#5a5f7a', '#7a809e', '#3e4258'] },
];
const BANNER_S = 1.8;
const rng = createRng(77);
const STARS = Array.from({ length: 70 }, () => ({ x: rng() * VIEW_W, y: rng() * 220, big: rng() < 0.15, tw: rng() * 6 }));
const EMBERS = Array.from({ length: 26 }, () => ({ x: rng() * VIEW_W, speed: 18 + rng() * 30, off: rng() * VIEW_H }));
const DINO = { body: '#4ade80', dark: '#16a34a', belly: '#d9f99d', spikes: '#f59e0b', hurt: '#94a3b8' };

export default function createDinoChomp(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let s: DinoState = createDinoState(toDifficulty(ctx.variant()));
  let bannerT = 0;
  const still = () => ctx.settings.reducedMotion;

  /** World and stage numbers (from 1) of the current stage. */
  const where = () => {
    const w = s.level.world;
    return { world: w + 1, stage: LEVELS.slice(0, s.levelIndex + 1).filter((l) => l.world === w).length };
  };
  const status = () => {
    const { world, stage } = where();
    ctx.onStatus?.(S.status(world, stage, Math.max(s.lives, 0), s.stars));
  };

  const doChomp = () => {
    const move = chomp(s);
    if (move === 'bite') beep(ctx.settings.sound, 180, 70, 'square');
    else if (move === 'spin') beep(ctx.settings.sound, 520, 140, 'triangle');
  };

  const update = (dt: number) => {
    bannerT += dt;
    const events = stepDino(s, dt);
    const sound = ctx.settings.sound;
    for (const e of events) {
      switch (e) {
        case 'jump':
          beep(sound, 440, 60, 'square');
          break;
        case 'star':
          beep(sound, 1175, 40, 'sine');
          ctx.onScore(s.score);
          break;
        case 'squash':
        case 'chomp':
          beep(sound, e === 'chomp' ? 150 : 220, 80, 'triangle');
          haptic(ctx.settings.vibration, 15);
          ctx.onScore(s.score);
          break;
        case 'clank':
          beep(sound, 900, 60, 'square');
          break;
        case 'crate':
          beep(sound, 300, 60, 'sawtooth');
          break;
        case 'bump':
          beep(sound, 660, 50, 'square');
          break;
        case 'spring':
          beep(sound, 330, 120, 'triangle');
          break;
        case 'checkpoint':
          beep(sound, 784, 90, 'sine');
          break;
        case 'life':
          beep(sound, 1319, 160, 'triangle');
          break;
        case 'hurt':
          beep(sound, 140, 260, 'sawtooth');
          haptic(ctx.settings.vibration, [40, 60, 40]);
          break;
        case 'clear':
          beep(sound, 988, 220, 'triangle');
          haptic(ctx.settings.vibration, 25);
          ctx.onScore(s.score);
          // Saved as soon as the stage is passed; after the last one, back to the first.
          ctx.onStage?.(s.levelIndex + 1 < LEVELS.length ? s.levelIndex + 2 : 1);
          break;
        case 'level':
          bannerT = 0;
          break;
        case 'won':
        case 'over':
          ctx.onScore(s.score);
          status();
          if (e === 'won') ctx.onShareText?.(S.share(s.score));
          loop.stop();
          render();
          ctx.onGameOver(s.score);
          return;
      }
    }
    status();
  };

  // ------------------------------------------------------------ backgrounds
  const theme = () => THEMES[s.level.world % THEMES.length]!;

  const drawBackground = (g: CanvasRenderingContext2D) => {
    const th = theme();
    const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, th.sky[0]);
    grad.addColorStop(1, th.sky[1]);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    const wrap = (x: number, span = VIEW_W) => ((x % span) + span) % span;
    switch (s.level.world) {
      case 0: {
        // Two rows of round-topped trees.
        const trees = (color: string, speed: number, base: number, size: number, gap: number) => {
          g.fillStyle = color;
          const span = VIEW_W + gap;
          for (let i = 0; i * gap < span; i++) {
            const x = wrap(i * gap - s.camX * speed, span) - gap / 2;
            const h = size * (1 + ((i * 7) % 3) * 0.2);
            g.fillRect(x - 3, base - h, 6, h);
            for (const [dx, dy, r] of [[0, 0, 0.55], [-0.35, 0.25, 0.4], [0.35, 0.25, 0.4]] as const) {
              g.beginPath();
              g.arc(x + dx * size, base - h + dy * size, r * size, 0, Math.PI * 2);
              g.fill();
            }
          }
          g.fillRect(0, base, VIEW_W, VIEW_H - base);
        };
        trees(th.far, 0.2, 240, 46, 70);
        trees(th.near, 0.45, 275, 38, 95);
        break;
      }
      case 1: {
        // Sun, then tall cliff columns.
        g.fillStyle = 'rgba(253,224,71,0.85)';
        g.beginPath();
        g.arc(390 - s.camX * 0.02, 62, 26, 0, Math.PI * 2);
        g.fill();
        const cliffs = (color: string, speed: number, base: number, gap: number, tall: number) => {
          g.fillStyle = color;
          const span = VIEW_W + gap * 2;
          for (let i = 0; i * gap < span; i++) {
            const x = wrap(i * gap - s.camX * speed, span) - gap;
            const h = tall * (0.55 + ((i * 5) % 4) * 0.15);
            const w = gap * 0.7;
            g.beginPath();
            g.moveTo(x, VIEW_H);
            g.lineTo(x + 4, base - h);
            g.lineTo(x + w * 0.4, base - h - 8);
            g.lineTo(x + w * 0.7, base - h + 2);
            g.lineTo(x + w - 3, base - h - 4);
            g.lineTo(x + w, VIEW_H);
            g.fill();
          }
        };
        cliffs(th.far, 0.2, 250, 80, 150);
        cliffs(th.near, 0.45, 290, 110, 120);
        break;
      }
      case 2: {
        // Jagged burnt trees and rising embers.
        const spikes = (color: string, speed: number, base: number, gap: number, tall: number) => {
          g.fillStyle = color;
          const span = VIEW_W + gap;
          for (let i = 0; i * gap < span; i++) {
            const x = wrap(i * gap - s.camX * speed, span) - gap / 2;
            const h = tall * (0.7 + ((i * 3) % 4) * 0.12);
            g.beginPath();
            g.moveTo(x - 14, base);
            g.lineTo(x - 2, base - h);
            g.lineTo(x + 2, base - h * 0.75);
            g.lineTo(x + 8, base - h * 0.95);
            g.lineTo(x + 14, base);
            g.fill();
            g.fillRect(x - 12, base - h * 0.55, 24, 3);
          }
          g.fillRect(0, base, VIEW_W, VIEW_H - base);
        };
        spikes(th.far, 0.2, 240, 44, 140);
        spikes(th.near, 0.45, 280, 64, 120);
        for (const e of EMBERS) {
          const y = still() ? e.off : VIEW_H - ((s.time * e.speed + e.off) % VIEW_H);
          const x = wrap(e.x - s.camX * 0.3 + (still() ? 0 : Math.sin(s.time + e.off) * 6));
          g.fillStyle = `rgba(251,146,60,${0.35 + (y / VIEW_H) * 0.5})`;
          g.fillRect(x, y, 2, 2);
        }
        break;
      }
      default: {
        // Stars, a spiral galaxy and a ringed planet.
        for (const st of STARS) {
          const tw = still() ? 0.7 : 0.45 + Math.abs(Math.sin(s.time * 1.5 + st.tw)) * 0.55;
          g.fillStyle = `rgba(255,255,255,${tw})`;
          const x = wrap(st.x - s.camX * 0.05);
          g.fillRect(x, st.y, st.big ? 2 : 1, st.big ? 2 : 1);
        }
        const gx = 330 - s.camX * 0.04;
        const gy = 80;
        const turn = still() ? 0 : s.time * 0.15;
        const glow = g.createRadialGradient(gx, gy, 2, gx, gy, 60);
        glow.addColorStop(0, 'rgba(216,180,254,0.55)');
        glow.addColorStop(1, 'rgba(216,180,254,0)');
        g.fillStyle = glow;
        g.fillRect(gx - 60, gy - 60, 120, 120);
        g.strokeStyle = 'rgba(196,181,253,0.55)';
        g.lineWidth = 3;
        for (let arm = 0; arm < 2; arm++) {
          g.beginPath();
          for (let k = 0; k <= 40; k++) {
            const a = turn + arm * Math.PI + k * 0.13;
            const r = 3 + k * 1.2;
            const x = gx + Math.cos(a) * r;
            const y = gy + Math.sin(a) * r * 0.6;
            if (k === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.stroke();
        }
        g.fillStyle = '#fef3c7';
        g.beginPath();
        g.arc(gx, gy, 4, 0, Math.PI * 2);
        g.fill();
        const px = 90 - s.camX * 0.08;
        g.fillStyle = '#f472b6';
        g.beginPath();
        g.arc(px, 150, 22, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#db2777';
        g.beginPath();
        g.arc(px - 6, 146, 6, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(253,230,138,0.8)';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(px, 150, 38, 9, -0.3, 0, Math.PI * 2);
        g.stroke();
      }
    }
  };

  // ------------------------------------------------------------ tiles
  const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number, spin = 0) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = spin - Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.fill();
  };

  const drawTile = (g: CanvasRenderingContext2D, t: string, cx: number, cy: number, x: number, y: number) => {
    const th = theme();
    switch (t) {
      case '#': {
        g.fillStyle = th.ground;
        g.fillRect(x, y, TILE, TILE);
        g.fillStyle = th.speck;
        if (s.level.world === 3) {
          g.beginPath();
          g.arc(x + 10, y + 18, 4, 0, Math.PI * 2);
          g.moveTo(x + 26.5, y + 26);
          g.arc(x + 24, y + 26, 2.5, 0, Math.PI * 2);
          g.fill();
        } else {
          g.fillRect(x + 6, y + 14, 4, 4);
          g.fillRect(x + 20, y + 23, 5, 3);
        }
        if (tileAt(s, cx, cy - 1) !== '#') {
          g.fillStyle = th.top;
          g.fillRect(x, y, TILE, 7);
          g.fillStyle = th.topLight;
          g.fillRect(x, y, TILE, 2);
          if (s.level.world === 0) {
            // Grass tufts.
            g.fillStyle = th.top;
            g.fillRect(x + 5, y - 3, 2, 3);
            g.fillRect(x + 19, y - 4, 2, 4);
          }
        }
        break;
      }
      case '=': {
        const [mid, light, dark] = th.block;
        g.fillStyle = mid;
        g.fillRect(x, y, TILE, TILE);
        g.fillStyle = light;
        g.fillRect(x, y, TILE, 4);
        g.fillRect(x, y, 4, TILE);
        g.fillStyle = dark;
        g.fillRect(x, y + TILE - 4, TILE, 4);
        g.fillRect(x + TILE - 4, y, 4, TILE);
        break;
      }
      case '-': {
        // A log.
        g.fillStyle = '#92603a';
        roundRectPath(g, x, y, TILE, 10, 4);
        g.fill();
        g.fillStyle = '#b47a4c';
        g.fillRect(x + 2, y + 2, TILE - 4, 2);
        g.fillStyle = '#6b4226';
        g.fillRect(x + 8, y + 6, 6, 2);
        break;
      }
      case 'c': {
        g.fillStyle = '#b7793f';
        g.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
        g.strokeStyle = '#7c4a1e';
        g.lineWidth = 3;
        g.strokeRect(x + 2.5, y + 2.5, TILE - 5, TILE - 5);
        g.beginPath();
        g.moveTo(x + 4, y + 4);
        g.lineTo(x + TILE - 4, y + TILE - 4);
        g.moveTo(x + TILE - 4, y + 4);
        g.lineTo(x + 4, y + TILE - 4);
        g.stroke();
        break;
      }
      case '?':
      case 'u': {
        const used = t === 'u';
        g.fillStyle = used ? '#4b4f63' : '#38bdf8';
        roundRectPath(g, x + 1, y + 1, TILE - 2, TILE - 2, 5);
        g.fill();
        g.fillStyle = used ? '#3a3d4f' : '#7dd3fc';
        roundRectPath(g, x + 4, y + 4, TILE - 8, TILE - 10, 4);
        g.fill();
        if (!used) {
          // A spotted egg.
          g.fillStyle = '#fefce8';
          g.beginPath();
          g.ellipse(x + TILE / 2, y + TILE / 2, 7, 9, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#4ade80';
          g.fillRect(x + TILE / 2 - 3, y + TILE / 2 - 4, 3, 3);
          g.fillRect(x + TILE / 2 + 1, y + TILE / 2 + 2, 3, 3);
        }
        break;
      }
      case '*': {
        // Bouncy mushroom set into the ground.
        g.fillStyle = th.ground;
        g.fillRect(x, y, TILE, TILE);
        g.fillStyle = '#fde68a';
        g.fillRect(x + 11, y + 6, 10, TILE - 6);
        g.fillStyle = '#ef4444';
        g.beginPath();
        g.ellipse(x + TILE / 2, y + 8, 16, 10, 0, Math.PI, 0);
        g.fill();
        g.fillRect(x, y + 7, TILE, 3);
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(x + 9, y + 3, 2.5, 0, Math.PI * 2);
        g.arc(x + 20, y + 1, 3, 0, Math.PI * 2);
        g.arc(x + 26, y + 6, 2, 0, Math.PI * 2);
        g.fill();
        break;
      }
      case '^': {
        g.fillStyle = s.level.world === 3 ? '#cbd5e1' : '#e2e8f0';
        for (let i = 0; i < 3; i++) {
          const bx = x + 2 + i * 10;
          g.beginPath();
          g.moveTo(bx, y + TILE);
          g.lineTo(bx + 5, y + 14);
          g.lineTo(bx + 10, y + TILE);
          g.fill();
        }
        break;
      }
      case '~': {
        // Flickering flames.
        const f = still() ? 0 : s.time * 9 + cx;
        const flame = (color: string, scale: number) => {
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(x + 1, y + TILE);
          for (let i = 0; i <= 4; i++) {
            const fx = x + 1 + i * 7.5;
            const h = (12 + Math.abs(Math.sin(f + i * 1.7)) * 8) * scale;
            g.lineTo(fx - 3.5, y + TILE - h * 0.4);
            g.lineTo(fx, y + TILE - h);
          }
          g.lineTo(x + TILE - 1, y + TILE);
          g.fill();
        };
        flame('#dc2626', 1);
        flame('#f97316', 0.75);
        flame('#fde047', 0.45);
        break;
      }
      case 'o': {
        const bob = still() ? 0 : Math.sin(s.time * 4 + cx) * 2;
        g.fillStyle = 'rgba(253,224,71,0.18)';
        g.beginPath();
        g.arc(x + TILE / 2, y + TILE / 2 + bob, 12, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = palette.amber;
        star(g, x + TILE / 2, y + TILE / 2 + bob, 9, still() ? 0 : Math.sin(s.time * 2 + cx) * 0.3);
        break;
      }
      case 'K': {
        // A nest flag: lit once you've touched it.
        const lit = s.checkpoint === cx;
        g.fillStyle = '#94a3b8';
        g.fillRect(x + 6, y - 22, 3, TILE + 22);
        g.fillStyle = lit ? '#4ade80' : '#475569';
        g.beginPath();
        g.moveTo(x + 9, y - 22);
        g.lineTo(x + 28, y - 15);
        g.lineTo(x + 9, y - 8);
        g.fill();
        g.fillStyle = '#92603a';
        g.beginPath();
        g.ellipse(x + 18, y + TILE - 5, 12, 5, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = lit ? '#fefce8' : '#cbd5e1';
        g.beginPath();
        g.ellipse(x + 18, y + TILE - 11, 5, 7, 0, 0, Math.PI * 2);
        g.fill();
        break;
      }
      case 'T': {
        // The trophy on its stand.
        const glow = 0.3 + (still() ? 0 : Math.sin(s.time * 3) * 0.1);
        g.fillStyle = `rgba(251,191,36,${glow})`;
        g.beginPath();
        g.arc(x + 16, y - 6, 30, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#64748b';
        g.fillRect(x + 2, y + 18, 28, 14);
        g.fillStyle = '#94a3b8';
        g.fillRect(x + 2, y + 18, 28, 3);
        g.fillStyle = '#fbbf24';
        g.fillRect(x + 8, y + 12, 16, 6);
        g.fillRect(x + 13, y + 2, 6, 10);
        g.beginPath();
        g.moveTo(x + 4, y - 22);
        g.lineTo(x + 28, y - 22);
        g.quadraticCurveTo(x + 28, y + 2, x + 16, y + 3);
        g.quadraticCurveTo(x + 4, y + 2, x + 4, y - 22);
        g.fill();
        g.strokeStyle = '#fbbf24';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x + 4, y - 13, 6, Math.PI / 2, (Math.PI * 3) / 2);
        g.arc(x + 28, y - 13, 6, -Math.PI / 2, Math.PI / 2);
        g.stroke();
        g.fillStyle = '#fde68a';
        g.fillRect(x + 8, y - 19, 3, 14);
        g.fillStyle = '#b45309';
        star(g, x + 16, y - 11, 5);
        break;
      }
    }
  };

  // ------------------------------------------------------------ creatures
  const eyes = (g: CanvasRenderingContext2D, x: number, y: number, look: number, gap = 7) => {
    g.fillStyle = '#fff';
    g.fillRect(x - gap / 2 - 2, y - 2, 5, 5);
    g.fillRect(x + gap / 2 - 2, y - 2, 5, 5);
    g.fillStyle = '#111827';
    g.fillRect(x - gap / 2 - 1 + look, y - 1, 3, 3);
    g.fillRect(x + gap / 2 - 1 + look, y - 1, 3, 3);
  };

  const drawCreature = (g: CanvasRenderingContext2D, e: Creature) => {
    const x = e.x - s.camX;
    const y = e.y;
    const cx = x + e.w / 2;
    const fade = e.gone !== null ? Math.max(0, 1 - e.gone * 2) : 1;
    const flat = e.gone !== null && e.how === 'squash';
    const look = e.vx < 0 ? -1 : e.vx > 0 ? 1 : 0;
    const wig = still() ? 0 : Math.sin(e.t * 14);
    g.globalAlpha = fade;
    g.save();
    if (flat) {
      g.translate(cx, y + e.h);
      g.scale(1.2, 0.35);
      g.translate(-cx, -(y + e.h));
    } else if (e.gone !== null) {
      // Chomped: a spinning tumble.
      g.translate(cx, y + e.h / 2);
      g.rotate(e.gone * 10);
      g.translate(-cx, -(y + e.h / 2));
    }
    switch (e.kind) {
      case 'beetle': {
        g.strokeStyle = '#1e1b4b';
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < 3; i++) {
          const lx = x + 6 + i * 7;
          g.moveTo(lx, y + e.h - 6);
          g.lineTo(lx + (i % 2 === 0 ? wig : -wig) * 2, y + e.h);
        }
        g.stroke();
        g.fillStyle = '#2563eb';
        g.beginPath();
        g.ellipse(cx, y + e.h - 8, e.w / 2, 9, 0, Math.PI, 0);
        g.fill();
        g.fillStyle = '#1e40af';
        g.fillRect(cx - 1, y + 2, 2, e.h - 10);
        g.fillStyle = '#60a5fa';
        g.fillRect(cx - 8, y + 5, 4, 3);
        const hx = look < 0 ? x - 2 : x + e.w - 6;
        g.fillStyle = '#1e1b4b';
        roundRectPath(g, hx, y + e.h - 13, 8, 8, 3);
        g.fill();
        g.fillStyle = '#fff';
        g.fillRect(hx + (look < 0 ? 1 : 4), y + e.h - 11, 3, 3);
        break;
      }
      case 'robot': {
        g.strokeStyle = '#94a3b8';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(cx, y + 2);
        g.lineTo(cx, y - 5);
        g.stroke();
        g.fillStyle = still() || Math.sin(e.t * 8) > 0 ? '#f87171' : '#7f1d1d';
        g.beginPath();
        g.arc(cx, y - 6, 2.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#9ca3af';
        roundRectPath(g, x, y + 2, e.w, 12, 3);
        g.fill();
        g.fillStyle = '#111827';
        g.fillRect(x + 3, y + 5, e.w - 6, 6);
        g.fillStyle = '#f43f5e';
        g.fillRect(cx - 2 + look * 4, y + 6, 5, 4);
        g.fillStyle = '#6b7280';
        g.fillRect(x + 2, y + 15, e.w - 4, 8);
        g.fillStyle = '#fbbf24';
        g.fillRect(cx - 3, y + 17, 6, 3);
        g.fillStyle = '#374151';
        g.fillRect(x + 3, y + 23, 6, 5);
        g.fillRect(x + e.w - 9, y + 23, 6, 5);
        break;
      }
      case 'mushroom': {
        g.fillStyle = '#fde68a';
        roundRectPath(g, cx - 6, y + 9, 12, e.h - 9, 4);
        g.fill();
        g.fillStyle = '#a855f7';
        g.beginPath();
        g.ellipse(cx, y + 10, e.w / 2, 10, 0, Math.PI, 0);
        g.fill();
        g.fillRect(x, y + 9, e.w, 3);
        g.fillStyle = '#f5d0fe';
        g.beginPath();
        g.arc(cx - 6, y + 4, 2.5, 0, Math.PI * 2);
        g.arc(cx + 5, y + 2, 3, 0, Math.PI * 2);
        g.fill();
        eyes(g, cx, y + 16, 0, 6);
        break;
      }
      case 'spider': {
        // The thread it hangs on.
        g.strokeStyle = 'rgba(226,232,240,0.6)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(cx, y + e.h / 2 - 140);
        g.lineTo(cx, y + 4);
        g.stroke();
        g.strokeStyle = '#111';
        g.lineWidth = 2;
        g.beginPath();
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i < 4; i++) {
            const ly = y + 5 + i * 3;
            g.moveTo(cx, ly);
            g.lineTo(cx + side * 9, ly - 4 + i * 1.5 + wig);
            g.lineTo(cx + side * 13, ly + 3 + i * 1.5);
          }
        }
        g.stroke();
        g.fillStyle = '#1f2937';
        g.beginPath();
        g.ellipse(cx, y + e.h / 2 + 1, 8, 7, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#ef4444';
        g.fillRect(cx - 4, y + e.h / 2 + 1, 2, 2);
        g.fillRect(cx + 2, y + e.h / 2 + 1, 2, 2);
        g.fillRect(cx - 1, y + e.h / 2 - 1, 2, 2);
        break;
      }
      case 'bird': {
        const flap = still() ? 0 : Math.sin(e.t * 12) * 7;
        g.fillStyle = '#ef4444';
        g.beginPath();
        g.ellipse(cx, y + e.h / 2 + 2, 10, 7, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#b91c1c';
        g.beginPath();
        g.moveTo(cx - 4, y + e.h / 2);
        g.lineTo(cx + 4, y + e.h / 2);
        g.lineTo(cx - 2, y + e.h / 2 - 8 - flap);
        g.fill();
        // Beak and tail on the side it flies towards.
        const f = look || 1;
        g.fillStyle = '#fbbf24';
        g.beginPath();
        g.moveTo(cx + f * 9, y + e.h / 2);
        g.lineTo(cx + f * 15, y + e.h / 2 + 2);
        g.lineTo(cx + f * 9, y + e.h / 2 + 4);
        g.fill();
        g.fillStyle = '#ef4444';
        g.beginPath();
        g.moveTo(cx - f * 8, y + e.h / 2);
        g.lineTo(cx - f * 15, y + e.h / 2 - 4);
        g.lineTo(cx - f * 14, y + e.h / 2 + 5);
        g.fill();
        g.fillStyle = '#fff';
        g.fillRect(cx + f * 4 - 1, y + e.h / 2 - 2, 3, 3);
        g.fillStyle = '#111';
        g.fillRect(cx + f * 4 + (f > 0 ? 1 : -1), y + e.h / 2 - 1, 1.5, 1.5);
        break;
      }
      case 'alien': {
        g.strokeStyle = '#4ade80';
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < 3; i++) {
          const tx = cx - 6 + i * 6;
          g.moveTo(tx, y + e.h - 6);
          g.quadraticCurveTo(tx + wig * 3, y + e.h, tx, y + e.h + 6);
        }
        g.stroke();
        g.fillStyle = '#22c55e';
        g.beginPath();
        g.arc(cx, y + e.h / 2 - 1, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(cx, y + e.h / 2 - 1, 7, 0, Math.PI * 2);
        g.fill();
        const p = s.player;
        const ang = Math.atan2(p.y - y, p.x - e.x);
        g.fillStyle = '#7c3aed';
        g.beginPath();
        g.arc(cx + Math.cos(ang) * 3, y + e.h / 2 - 1 + Math.sin(ang) * 3, 3.5, 0, Math.PI * 2);
        g.fill();
        break;
      }
    }
    g.restore();
    g.globalAlpha = 1;
  };

  // ------------------------------------------------------------ the dino
  const drawDino = (g: CanvasRenderingContext2D) => {
    const p = s.player;
    if (s.phase === 'play' && p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0) return;
    const dying = s.phase === 'dying';
    const body = dying ? DINO.hurt : DINO.body;
    const dark = dying ? '#64748b' : DINO.dark;
    const fx = p.x - s.camX + p.w / 2;
    const fy = p.y + p.h;
    // Jaws: wide open at the start of a bite, snapping shut by the end.
    const open = p.bite > 0 ? Math.sin((p.bite / BITE_T) * Math.PI) * 0.6 + 0.1 : dying ? 0.5 : 0;
    const running = p.onGround && Math.abs(p.vx) > 20 && !still();
    const step = running ? Math.sin(s.time * 20) * 3 : 0;

    g.save();
    g.translate(fx, fy);
    if (p.spin > 0) {
      const turns = still() ? 0 : (1 - p.spin / SPIN_T) * Math.PI * 4;
      g.translate(0, -14);
      g.rotate(turns * p.facing);
      g.translate(0, 14);
    }
    if (dying) {
      g.translate(0, -14);
      g.rotate(Math.PI);
      g.translate(0, 14);
    }
    g.scale(p.facing, 1);

    // Spin blur ring.
    if (p.spin > 0) {
      g.strokeStyle = 'rgba(253,224,71,0.5)';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, -14, 24, 0, Math.PI * 2);
      g.stroke();
    }

    // Legs.
    g.fillStyle = dark;
    g.fillRect(-8, -7 + Math.max(0, step), 6, 7 - Math.max(0, step));
    g.fillRect(1, -7 + Math.max(0, -step), 6, 7 - Math.max(0, -step));
    // Tail.
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-6, -19);
    g.quadraticCurveTo(-18, -16, -24, -6 + (running ? step * 0.4 : 0));
    g.quadraticCurveTo(-14, -9, -4, -8);
    g.fill();
    // Back spikes, as in the sketch.
    g.fillStyle = dying ? '#cbd5e1' : DINO.spikes;
    for (let i = 0; i < 4; i++) {
      const sx = -15 + i * 5;
      const sy = -17 - (i > 0 && i < 3 ? 4 : 1);
      g.beginPath();
      g.moveTo(sx - 3, sy + 3);
      g.lineTo(sx, sy - 4);
      g.lineTo(sx + 3, sy + 3);
      g.fill();
    }
    // Body and belly.
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(-2, -13, 11, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = dying ? '#e2e8f0' : DINO.belly;
    g.beginPath();
    g.ellipse(1, -10, 6, 5, 0, 0, Math.PI * 2);
    g.fill();
    // Tiny arm (a punch while biting).
    g.strokeStyle = dark;
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(5, -14);
    g.lineTo(p.bite > 0 ? 12 : 9, p.bite > 0 ? -14 : -11);
    g.stroke();
    g.lineCap = 'butt';
    // Neck.
    g.fillStyle = body;
    g.fillRect(1, -25, 8, 12);

    // Lower jaw, hinged at the back of the head.
    g.save();
    g.translate(3, -21);
    g.rotate(open * 0.6);
    g.fillStyle = body;
    roundRectPath(g, 0, 0, 15, 5, 2);
    g.fill();
    g.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(5 + i * 3.5, 0);
      g.lineTo(6.5 + i * 3.5, -2.5);
      g.lineTo(8 + i * 3.5, 0);
      g.fill();
    }
    g.restore();

    // Upper head.
    g.save();
    g.translate(3, -21);
    g.rotate(-open);
    g.fillStyle = body;
    roundRectPath(g, -2, -10, 20, 10, 4);
    g.fill();
    g.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(4 + i * 3.5, 0);
      g.lineTo(5.5 + i * 3.5, 3);
      g.lineTo(7 + i * 3.5, 0);
      g.fill();
    }
    // Nostril and eye.
    g.fillStyle = dark;
    g.fillRect(14, -8, 2, 2);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(6, -6, 3.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#111827';
    if (dying) {
      g.fillRect(4, -6.5, 4.5, 1.5);
    } else {
      g.beginPath();
      g.arc(7, -6, 1.7, 0, Math.PI * 2);
      g.fill();
      if (p.bite > 0 || p.spin > 0) {
        // Fierce brow.
        g.fillStyle = dark;
        g.fillRect(3, -10.5, 6, 2);
      }
    }
    g.restore();
    g.restore();
  };

  // ------------------------------------------------------------ frame
  const render = () => {
    const g = prepareContext(ctx.canvas, VIEW_W, VIEW_H);
    if (!g) return;
    drawBackground(g);

    const c0 = Math.max(0, Math.floor(s.camX / TILE) - 1);
    const c1 = Math.min(s.cols - 1, Math.ceil((s.camX + VIEW_W) / TILE) + 1);
    for (let cy = 0; cy < ROWS; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        const t = s.grid[cy]![cx]!;
        if (t !== ' ') drawTile(g, t, cx, cy, cx * TILE - s.camX, cy * TILE);
      }
    }
    for (const e of s.creatures) drawCreature(g, e);
    drawDino(g);

    g.font = '700 13px ui-monospace, Menlo, monospace';
    g.textAlign = 'center';
    for (const pop of s.pops) {
      const k = pop.t / 0.7;
      g.globalAlpha = 1 - k;
      g.fillStyle = pop.text === '+10' ? palette.amber : '#fff';
      g.fillText(pop.text === 'clank!' ? S.clank : pop.text, pop.x - s.camX, pop.y - k * 24);
      g.globalAlpha = 1;
    }

    const title = (text: string, sub?: string) => {
      g.fillStyle = 'rgba(11,21,48,0.65)';
      roundRectPath(g, VIEW_W / 2 - 140, 10, 280, sub ? 60 : 40, 12);
      g.fill();
      g.fillStyle = palette.text;
      g.textAlign = 'center';
      g.font = '700 20px ui-monospace, Menlo, monospace';
      g.fillText(text, VIEW_W / 2, 37);
      if (sub) {
        g.font = '600 13px system-ui, sans-serif';
        g.fillStyle = palette.muted;
        g.fillText(sub, VIEW_W / 2, 58);
      }
    };
    if (s.phase === 'clear') title(S.clear, '+300');
    else if (bannerT < BANNER_S && s.phase === 'play' && s.time > 0)
      title(S.world(where().world, where().stage), S.levels[s.levelIndex] ?? s.level.name);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = createDinoState(toDifficulty(ctx.variant()), (ctx.stage?.().n ?? 1) - 1);
    bannerT = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __dinoState?: () => DinoState }).__dinoState = () => s;
  }

  return {
    start: () => loop.start(),
    pause() {
      s.keys.left = s.keys.right = false;
      releaseJump(s);
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'direction') {
        if (action.dir === 'left') s.keys.left = action.pressed;
        else if (action.dir === 'right') s.keys.right = action.pressed;
        else if (action.dir === 'up') {
          if (action.pressed) pressJump(s);
          else releaseJump(s);
        } else if (action.dir === 'down' && action.pressed) doChomp();
      } else if (action.type === 'primary') {
        pressJump(s);
      } else if (action.type === 'primaryUp') {
        releaseJump(s);
      }
    },
    dispose: () => loop.stop(),
  };
}
