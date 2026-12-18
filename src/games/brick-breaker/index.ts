import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { BALL_R, createBrickState, H, LEVELS, launch, PADDLE_H, PADDLE_Y, paddleWidth, stepBricks, W, type Brick, type BrickState, type PowerKind } from './logic';
import { toDifficulty } from '../shared/difficulty';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const HUES = [0, 28, 48, 160, 195, 265];
/** Background per world: top, bottom, accent. */
const SKY: [string, string, string][] = [
  ['#0b1530', '#1e3a8a', '#60a5fa'],
  ['#1a0b2e', '#6b21a8', '#e879f9'],
  ['#052e2b', '#0f766e', '#5eead4'],
  ['#2a0a0a', '#9a3412', '#fdba74'],
  ['#0a0a0a', '#334155', '#fde047'],
];
const POWER: Record<PowerKind, { col: string; ch: string }> = {
  wide: { col: '#22c55e', ch: '↔' },
  multi: { col: '#3b82f6', ch: '⁂' },
  slow: { col: '#a855f7', ch: '◷' },
  fire: { col: '#f97316', ch: '🔥' },
  life: { col: '#ef4444', ch: '♥' },
};

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  col: string;
}

export default function createBrickBreaker(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let s: BrickState = createBrickState(toDifficulty(ctx.variant()));
  let lastScore = -1;
  let sparks: Spark[] = [];
  let trail: { x: number; y: number }[] = [];
  let banner = 0;
  let shake = 0;
  let time = 0;
  const rm = () => ctx.settings.reducedMotion;

  const status = () => ctx.onStatus?.(S.status(s.level, s.lives));

  const update = (dt: number) => {
    time += dt;
    banner = Math.max(0, banner - dt);
    shake = Math.max(0, shake - dt);
    const events = stepBricks(s, dt);
    for (const b of s.broke) {
      if (rm()) break;
      for (let k = 0; k < 8; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 120;
        sparks.push({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.5 + Math.random() * 0.3, col: `hsl(${HUES[b.col % 6]},85%,60%)` });
      }
    }
    for (const sp of sparks) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 320 * dt;
      sp.life -= dt;
    }
    sparks = sparks.filter((sp) => sp.life > 0);
    if (!s.stuck) {
      trail.unshift({ x: s.ball.x, y: s.ball.y });
      trail.length = Math.min(trail.length, 8);
    } else trail = [];
    for (const e of events) {
      if (e === 'brick') beep(ctx.settings.sound, 520 + Math.random() * 80, 40);
      else if (e === 'steel') beep(ctx.settings.sound, 1200, 30, 'square', 0.03);
      else if (e === 'paddle') beep(ctx.settings.sound, 330, 40);
      else if (e === 'boom') {
        beep(ctx.settings.sound, 90, 220, 'sawtooth');
        haptic(ctx.settings.vibration, 40);
        shake = 0.25;
      } else if (e === 'power') beep(ctx.settings.sound, 760, 90, 'triangle');
      else if (e === 'life') beep(ctx.settings.sound, 1046, 160, 'sine');
      else if (e === 'lost') {
        beep(ctx.settings.sound, 140, 200, 'sawtooth');
        haptic(ctx.settings.vibration, 60);
      } else if (e === 'level') {
        beep(ctx.settings.sound, 880, 150, 'triangle');
        banner = 2;
        ctx.onStage?.(Math.min(s.level, LEVELS));
      }
    }
    if (events.includes('lost') || events.includes('level') || events.includes('life')) status();
    if (s.score !== lastScore) {
      lastScore = s.score;
      ctx.onScore(s.score);
    }
    if (events.includes('over')) {
      loop.stop();
      render();
      ctx.onGameOver(s.score);
    }
  };

  const brick = (g: CanvasRenderingContext2D, br: Brick) => {
    const { x, y, w, h } = br;
    if (br.kind === 'steel') {
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#e2e8f0');
      gr.addColorStop(1, '#64748b');
      g.fillStyle = gr;
      roundRectPath(g, x, y, w, h, 3);
      g.fill();
      g.fillStyle = '#475569';
      for (const rx of [x + 5, x + w - 5]) {
        g.beginPath();
        g.arc(rx, y + h / 2, 2, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    const hue = br.kind === 'bomb' ? 0 : HUES[br.col % 6]!;
    const light = br.kind === 'bomb' ? 22 : 52;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, `hsl(${hue},85%,${light + 16}%)`);
    gr.addColorStop(1, `hsl(${hue},80%,${light - 8}%)`);
    g.fillStyle = gr;
    roundRectPath(g, x, y, w, h, 4);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x + 3, y + 2, w - 6, 3);
    if (br.kind === 'bomb') {
      g.fillStyle = '#111';
      g.beginPath();
      g.arc(x + w / 2, y + h / 2 + 1, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = Math.floor(time * 6) % 2 && !rm() ? '#fde047' : '#f97316';
      g.fillRect(x + w / 2 + 3, y + 3, 3, 3);
    }
    if (br.kind === 'tough') {
      // Thicker rim for tough bricks, and cracks as they weaken (shape, not just colour).
      g.strokeStyle = 'rgba(15,23,42,0.6)';
      g.lineWidth = 2;
      roundRectPath(g, x + 3, y + 3, w - 6, h - 6, 2);
      g.stroke();
      if (br.hp < br.max) {
        g.strokeStyle = 'rgba(15,23,42,0.75)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x + w * 0.3, y + 2);
        g.lineTo(x + w * 0.45, y + h * 0.55);
        g.lineTo(x + w * 0.35, y + h - 2);
        if (br.max - br.hp > 1) {
          g.moveTo(x + w * 0.7, y + 2);
          g.lineTo(x + w * 0.6, y + h * 0.5);
          g.lineTo(x + w * 0.75, y + h - 2);
        }
        g.stroke();
      }
    }
  };

  const ball = (g: CanvasRenderingContext2D, x: number, y: number) => {
    const fire = s.fireT > 0;
    const gr = g.createRadialGradient(x - 2, y - 2, 1, x, y, BALL_R);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(1, fire ? '#f97316' : '#cbd5e1');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, BALL_R, 0, Math.PI * 2);
    g.fill();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const world = Math.floor(((s.level - 1) % LEVELS) / 6);
    const [top, bot, acc] = SKY[world]!;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, top);
    bg.addColorStop(1, bot);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (let k = 0; k < 50; k++) {
      const tw = rm() ? 1 : 0.5 + Math.sin(time * 2 + k) * 0.5;
      g.globalAlpha = 0.3 + tw * 0.4;
      g.fillRect((k * 97) % W, (k * 53 + 7) % (H - 60), 2, 2);
    }
    g.globalAlpha = 1;
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    for (const br of s.bricks) brick(g, br);
    for (const p of s.powers) {
      const pw = POWER[p.kind];
      g.fillStyle = pw.col;
      roundRectPath(g, p.x - 16, p.y - 8, 32, 16, 8);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = '#fff';
      g.font = '800 12px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(pw.ch, p.x, p.y + 1);
    }
    for (const sp of sparks) {
      g.globalAlpha = Math.min(1, sp.life * 2);
      g.fillStyle = sp.col;
      g.fillRect(sp.x - 2, sp.y - 2, 4, 4);
    }
    g.globalAlpha = 1;
    // Ball trail, then balls.
    trail.forEach((p, i) => {
      g.globalAlpha = (1 - i / trail.length) * 0.35;
      g.fillStyle = s.fireT > 0 ? '#fb923c' : acc;
      g.beginPath();
      g.arc(p.x, p.y, BALL_R * (1 - i / 10), 0, Math.PI * 2);
      g.fill();
    });
    g.globalAlpha = 1;
    ball(g, s.ball.x, s.ball.y);
    for (const e of s.extra) ball(g, e.x, e.y);
    // Paddle: a glowing capsule.
    const pw = paddleWidth(s);
    g.shadowColor = acc;
    g.shadowBlur = rm() ? 0 : 10;
    const pg = g.createLinearGradient(0, PADDLE_Y, 0, PADDLE_Y + PADDLE_H);
    pg.addColorStop(0, s.wideT > 0 ? '#86efac' : '#e2e8f0');
    pg.addColorStop(1, s.wideT > 0 ? '#16a34a' : acc);
    g.fillStyle = pg;
    roundRectPath(g, s.paddleX - pw / 2, PADDLE_Y, pw, PADDLE_H, PADDLE_H / 2);
    g.fill();
    g.shadowBlur = 0;
    g.restore();
    // HUD: level, lives and active power timers.
    g.font = '800 15px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#e2e8f0';
    g.fillText(S.level(s.level, S.worlds[world]!), 14, 22);
    g.textAlign = 'right';
    g.fillStyle = '#fca5a5';
    g.fillText('♥'.repeat(Math.min(8, s.lives)) + (s.lives > 8 ? `+${s.lives - 8}` : ''), W - 14, 22);
    const active: [string, number, number][] = [
      ['↔', s.wideT, 12],
      ['◷', s.slowT, 8],
      ['🔥', s.fireT, 6],
    ];
    let ax = 14;
    for (const [ch, t, max] of active) {
      if (t <= 0) continue;
      g.fillStyle = 'rgba(255,255,255,0.15)';
      g.fillRect(ax, 40, 46, 6);
      g.fillStyle = acc;
      g.fillRect(ax, 40, 46 * (t / max), 6);
      g.textAlign = 'left';
      g.fillStyle = '#fff';
      g.font = '700 11px system-ui, sans-serif';
      g.fillText(ch, ax + 50, 43);
      ax += 70;
    }
    g.textAlign = 'center';
    if (banner > 0) {
      g.globalAlpha = Math.min(1, banner);
      g.fillStyle = acc;
      g.font = '900 30px Georgia, serif';
      g.fillText(S.level(s.level, S.worlds[world]!), W / 2, H / 2);
      g.globalAlpha = 1;
    }
    if (s.stuck && !s.over) {
      g.fillStyle = 'rgba(226,232,240,0.85)';
      g.font = '600 18px system-ui, sans-serif';
      g.fillText(S.launch, W / 2, PADDLE_Y - 60);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = createBrickState(toDifficulty(ctx.variant()), ctx.stage?.().n);
    lastScore = 0;
    sparks = [];
    trail = [];
    banner = 2;
    ctx.onScore(0);
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __bricks: () => s });

  return {
    start: () => loop.start(),
    pause() {
      s.keys.left = s.keys.right = false;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'direction') {
        if (a.dir === 'left') s.keys.left = a.pressed;
        else if (a.dir === 'right') s.keys.right = a.pressed;
        else if (a.dir === 'up' && a.pressed) launch(s);
      } else if (a.type === 'pointer') {
        s.target = a.x;
      } else if (a.type === 'primary') {
        launch(s);
      }
    },
    dispose: () => loop.stop(),
  };
}
