import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { createRng } from '../shared/math';
import { toDifficulty } from '../shared/difficulty';
import { LEVELS } from './levels';
import {
  createLeapState,
  pressJump,
  releaseJump,
  ROWS,
  stepLeap,
  tileAt,
  TILE,
  VIEW_H,
  VIEW_W,
  type Enemy,
  type LeapState,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

/** Dusk palettes per level: sky top, sky bottom, far hills, near hills. */
const SKIES = [
  ['#1b2a5c', '#3b4f8f', '#24366b', '#1a2a55'],
  ['#14324a', '#2c6170', '#1d4656', '#163847'],
  ['#1e1846', '#4a3a7a', '#2c2560', '#221d4d'],
  ['#3a1d3a', '#7a3b4f', '#4f2741', '#3c1f35'],
  ['#0d1636', '#27407a', '#18275a', '#111d45'],
];
const BANNER_S = 1.8;
const starRng = createRng(21);
const STARS = Array.from({ length: 34 }, () => ({ x: starRng() * VIEW_W, y: starRng() * 150, big: starRng() < 0.2 }));

export default function createLumoLeap(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  let s: LeapState = createLeapState(toDifficulty(ctx.variant()));
  let bannerT = 0;

  const status = () =>
    ctx.onStatus?.(S.status(s.levelIndex + 1, LEVELS.length, Math.max(s.lives, 0), s.sparks));

  const update = (dt: number) => {
    bannerT += dt;
    const events = stepLeap(s, dt);
    const sound = ctx.settings.sound;
    for (const e of events) {
      switch (e) {
        case 'jump':
          beep(sound, 440, 60, 'square');
          break;
        case 'spark':
          beep(sound, 1175, 40, 'sine');
          ctx.onScore(s.score);
          status();
          break;
        case 'stomp':
          beep(sound, 220, 70, 'triangle');
          haptic(ctx.settings.vibration, 15);
          ctx.onScore(s.score);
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
          status();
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
          status();
          break;
        case 'won':
        case 'over':
          ctx.onScore(s.score);
          status();
          if (e === 'won') {
            ctx.onShareText?.(S.share(s.score));
          }
          loop.stop();
          render();
          ctx.onGameOver(s.score);
          return;
      }
    }
    // Lives change on respawn, which has no event of its own.
    status();
  };

  // ------------------------------------------------------------ drawing
  const drawBackground = (g: CanvasRenderingContext2D) => {
    const sky = SKIES[s.levelIndex % SKIES.length]!;
    const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, sky[0]!);
    grad.addColorStop(1, sky[1]!);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    // Stars.
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (const st of STARS) {
      const x = (st.x - s.camX * 0.05 + VIEW_W * 4) % VIEW_W;
      g.fillRect(x, st.y, st.big ? 2 : 1, st.big ? 2 : 1);
    }
    // Two layers of soft hills for depth.
    const hills = (color: string, speed: number, base: number, amp: number, wave: number) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, VIEW_H);
      for (let x = 0; x <= VIEW_W; x += 8) {
        const wx = x + s.camX * speed;
        g.lineTo(x, base - Math.abs(Math.sin(wx / wave)) * amp - Math.sin(wx / (wave * 0.37)) * amp * 0.25);
      }
      g.lineTo(VIEW_W, VIEW_H);
      g.fill();
    };
    hills(sky[2]!, 0.2, 230, 70, 140);
    hills(sky[3]!, 0.45, 270, 50, 90);
  };

  const drawTile = (g: CanvasRenderingContext2D, t: string, cx: number, cy: number, x: number, y: number) => {
    switch (t) {
      case '#': {
        g.fillStyle = '#1c2a4a';
        g.fillRect(x, y, TILE, TILE);
        g.fillStyle = '#243659';
        g.fillRect(x + 6, y + 12, 4, 4);
        g.fillRect(x + 20, y + 22, 4, 4);
        if (tileAt(s, cx, cy - 1) !== '#') {
          g.fillStyle = '#14b8a6';
          g.fillRect(x, y, TILE, 8);
          g.fillStyle = '#2dd4bf';
          g.fillRect(x, y, TILE, 3);
          g.fillStyle = '#0f766e';
          g.fillRect(x + 4, y + 8, 4, 3);
          g.fillRect(x + 18, y + 8, 6, 3);
        }
        break;
      }
      case '=': {
        g.fillStyle = '#3c4a70';
        g.fillRect(x, y, TILE, TILE);
        g.fillStyle = '#56648c';
        g.fillRect(x, y, TILE, 4);
        g.fillRect(x, y, 4, TILE);
        g.fillStyle = '#28324f';
        g.fillRect(x, y + TILE - 4, TILE, 4);
        g.fillRect(x + TILE - 4, y, 4, TILE);
        break;
      }
      case '-': {
        g.fillStyle = '#b07a4a';
        g.fillRect(x, y, TILE, 7);
        g.fillStyle = '#7a5230';
        g.fillRect(x, y + 7, TILE, 3);
        g.fillRect(x + 4, y + 10, 3, 6);
        g.fillRect(x + TILE - 7, y + 10, 3, 6);
        break;
      }
      case '?':
      case 'u': {
        const used = t === 'u';
        g.fillStyle = used ? '#4b4f63' : '#f59e0b';
        roundRectPath(g, x + 1, y + 1, TILE - 2, TILE - 2, 5);
        g.fill();
        g.fillStyle = used ? '#3a3d4f' : '#fbbf24';
        roundRectPath(g, x + 4, y + 4, TILE - 8, TILE - 10, 4);
        g.fill();
        if (!used) {
          g.fillStyle = '#7c2d12';
          diamond(g, x + TILE / 2, y + TILE / 2 - 2, 6);
        }
        break;
      }
      case '*': {
        // Launch pad set into the ground: run or land on it to bounce.
        g.fillStyle = '#1c2a4a';
        g.fillRect(x, y, TILE, TILE);
        g.strokeStyle = '#94a3b8';
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < 4; i++) {
          g.moveTo(x + 7, y + 12 + i * 5);
          g.lineTo(x + TILE - 7, y + 14 + i * 5);
        }
        g.stroke();
        g.fillStyle = '#f87171';
        roundRectPath(g, x + 1, y, TILE - 2, 9, 4);
        g.fill();
        g.fillStyle = '#fecaca';
        g.fillRect(x + 5, y + 2, TILE - 10, 2);
        break;
      }
      case '^': {
        g.fillStyle = '#fb7185';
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
      case 'o': {
        const bob = ctx.settings.reducedMotion ? 0 : Math.sin(s.time * 4 + cx) * 2;
        const w = ctx.settings.reducedMotion ? 7 : 3 + Math.abs(Math.cos(s.time * 3 + cx)) * 5;
        g.fillStyle = 'rgba(253,224,71,0.16)';
        g.beginPath();
        g.arc(x + TILE / 2, y + TILE / 2 + bob, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = palette.amber;
        g.beginPath();
        g.moveTo(x + TILE / 2, y + 6 + bob);
        g.lineTo(x + TILE / 2 + w, y + TILE / 2 + bob);
        g.lineTo(x + TILE / 2, y + TILE - 6 + bob);
        g.lineTo(x + TILE / 2 - w, y + TILE / 2 + bob);
        g.fill();
        break;
      }
      case 'K': {
        const lit = s.checkpoint === cx;
        g.fillStyle = '#64748b';
        g.fillRect(x + 14, y - 8, 4, TILE + 8);
        g.fillStyle = lit ? '#5eead4' : '#334155';
        roundRectPath(g, x + 8, y - 18, 16, 14, 4);
        g.fill();
        if (lit) {
          g.fillStyle = 'rgba(94,234,212,0.25)';
          g.beginPath();
          g.arc(x + 16, y - 11, 18, 0, Math.PI * 2);
          g.fill();
        }
        break;
      }
      case 'F': {
        const glow = 0.35 + (ctx.settings.reducedMotion ? 0 : Math.sin(s.time * 3) * 0.1);
        g.fillStyle = '#94a3b8';
        g.fillRect(x + 13, y - TILE * 3, 6, TILE * 4);
        g.fillStyle = `rgba(251,191,36,${glow})`;
        g.beginPath();
        g.arc(x + 16, y - TILE * 3, 26, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = palette.amber;
        g.beginPath();
        g.arc(x + 16, y - TILE * 3, 10, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = palette.cyan;
        g.beginPath();
        g.moveTo(x + 19, y - TILE * 2 - 20);
        g.lineTo(x + 40, y - TILE * 2 - 12);
        g.lineTo(x + 19, y - TILE * 2 - 4);
        g.fill();
        break;
      }
    }
  };

  const drawEnemy = (g: CanvasRenderingContext2D, e: Enemy) => {
    const x = e.x - s.camX;
    if (e.kind === 'grub') {
      const flat = e.squashed !== null;
      const h = flat ? 7 : e.h;
      const y = e.y + e.h - h;
      g.fillStyle = '#f97316';
      roundRectPath(g, x, y, e.w, h, flat ? 3 : 8);
      g.fill();
      g.fillStyle = '#fdba74';
      if (!flat) {
        for (let i = 0; i < 3; i++) g.fillRect(x + 4 + i * 7, y + 3, 3, h - 8);
        const look = e.vx < 0 ? 0 : e.w - 10;
        g.fillStyle = '#fff';
        g.fillRect(x + look + 2, y + 4, 6, 6);
        g.fillStyle = '#1e1b4b';
        g.fillRect(x + look + (e.vx < 0 ? 2 : 5), y + 6, 3, 3);
      }
    } else {
      const y = e.y;
      const fade = e.squashed !== null ? Math.max(0, 1 - e.squashed * 2) : 1;
      g.globalAlpha = fade;
      g.fillStyle = 'rgba(167,139,250,0.3)';
      g.beginPath();
      g.arc(x + e.w / 2, y + e.h / 2, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#a78bfa';
      g.beginPath();
      g.arc(x + e.w / 2, y + e.h / 2 - 1, 10, Math.PI, 0);
      g.lineTo(x + e.w / 2 + 10, y + e.h);
      for (let i = 0; i < 4; i++) {
        g.lineTo(x + e.w / 2 + 10 - (i * 2 + 1) * 2.5, y + e.h - (i % 2 === 0 ? 5 : 0));
      }
      g.lineTo(x + e.w / 2 - 10, y + e.h);
      g.fill();
      g.fillStyle = '#1e1b4b';
      g.fillRect(x + e.w / 2 - 5, y + 7, 3, 4);
      g.fillRect(x + e.w / 2 + 2, y + 7, 3, 4);
      g.globalAlpha = 1;
    }
  };

  const drawPlayer = (g: CanvasRenderingContext2D) => {
    const p = s.player;
    if (s.phase === 'play' && p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0) return;
    // Squash and stretch with vertical speed.
    const stretch = ctx.settings.reducedMotion ? 0 : Math.max(-0.18, Math.min(0.18, -p.vy / 3000));
    const w = p.w * (1 - stretch);
    const h = p.h * (1 + stretch);
    const x = p.x - s.camX + (p.w - w) / 2;
    const y = p.y + (p.h - h);
    const dying = s.phase === 'dying';
    // Antenna with a glowing bulb.
    g.strokeStyle = '#5eead4';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + w / 2, y + 2);
    g.lineTo(x + w / 2 - p.facing * 4, y - 7);
    g.stroke();
    g.fillStyle = 'rgba(253,224,71,0.35)';
    g.beginPath();
    g.arc(x + w / 2 - p.facing * 4, y - 8, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fde047';
    g.beginPath();
    g.arc(x + w / 2 - p.facing * 4, y - 8, 3, 0, Math.PI * 2);
    g.fill();
    // Body.
    g.fillStyle = dying ? '#94a3b8' : '#2dd4bf';
    roundRectPath(g, x, y, w, h, 9);
    g.fill();
    g.fillStyle = dying ? '#cbd5e1' : '#99f6e4';
    roundRectPath(g, x + 3, y + h * 0.55, w - 6, h * 0.35, 6);
    g.fill();
    // Eye looks where Lumo is heading.
    const ex = x + w / 2 + p.facing * 3;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(ex, y + h * 0.36, 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0b1530';
    if (dying) {
      g.fillRect(ex - 3, y + h * 0.36 - 1, 6, 2);
    } else {
      g.beginPath();
      g.arc(ex + p.facing * 1.5, y + h * 0.36, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    // Little feet.
    if (!dying) {
      const step = p.onGround && Math.abs(p.vx) > 20 && !ctx.settings.reducedMotion ? Math.sin(s.time * 22) * 2 : 0;
      g.fillStyle = '#0f766e';
      g.fillRect(x + 3, y + h - 3 + step, 6, 3);
      g.fillRect(x + w - 9, y + h - 3 - step, 6, 3);
    }
  };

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
    for (const e of s.enemies) drawEnemy(g, e);
    drawPlayer(g);

    for (const pop of s.pops) {
      const k = pop.t / 0.6;
      g.globalAlpha = 1 - k;
      g.fillStyle = pop.kind === 'stomp' ? '#fff' : palette.amber;
      g.font = '700 14px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(pop.kind === 'stomp' ? '+50' : '+10', pop.x - s.camX, pop.y - k * 24);
      g.globalAlpha = 1;
    }

    // Level title card and messages.
    const title = (text: string, sub?: string) => {
      g.fillStyle = 'rgba(11,21,48,0.6)';
      roundRectPath(g, VIEW_W / 2 - 130, 10, 260, sub ? 60 : 40, 12);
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
      title(S.world(s.levelIndex + 1), S.levels[s.levelIndex] ?? s.level.name);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createLeapState(toDifficulty(ctx.variant()), (ctx.stage?.().n ?? 1) - 1);
    bannerT = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __lumoState?: () => LeapState }).__lumoState = () => s;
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
        }
      } else if (action.type === 'primary') {
        pressJump(s);
      } else if (action.type === 'primaryUp') {
        releaseJump(s);
      }
    },
    dispose: () => loop.stop(),
  };
}

function diamond(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r, y);
  g.fill();
}
