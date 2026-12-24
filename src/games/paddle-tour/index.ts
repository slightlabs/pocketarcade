import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { BALL_R, CPU_Y, createPaddleState, H, PADDLE_H, PADDLE_W, PLAYER_Y, rivalOf, RIVALS, stepPaddle, W, type PaddleState } from './logic';
import { toDifficulty } from '../shared/difficulty';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const YOU = '#2dd4bf';

export default function createPaddleTour(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let s: PaddleState = createPaddleState(Math.random, toDifficulty(ctx.variant()));
  let trail: { x: number; y: number }[] = [];
  let sparks: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let intro = 2.2;
  let flash = 0;
  const rm = () => ctx.settings.reducedMotion;

  const status = () => ctx.onStatus?.(S.status(s.set, s.playerPoints, s.cpuPoints));
  const burst = (x: number, y: number, col: string, n = 10) => {
    if (rm()) return;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 140;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.3, col });
    }
  };

  const update = (dt: number) => {
    intro = Math.max(0, intro - dt);
    flash = Math.max(0, flash - dt);
    const events = stepPaddle(s, dt);
    for (const e of events) {
      const r = rivalOf(s.set);
      if (e === 'paddle') {
        beep(ctx.settings.sound, s.ball.vy < 0 ? 440 : 520, 40);
        burst(s.ball.x, s.ball.y, s.ball.vy < 0 ? YOU : r.col, 8);
      } else if (e === 'smash') {
        beep(ctx.settings.sound, 980, 90, 'square', 0.05);
        haptic(ctx.settings.vibration, 25);
        burst(s.ball.x, s.ball.y, '#fde047', 18);
        flash = 0.15;
      } else if (e === 'smash-ready') beep(ctx.settings.sound, 1320, 80, 'triangle');
      else if (e === 'wall') beep(ctx.settings.sound, 300, 30);
      else if (e === 'player-point') beep(ctx.settings.sound, 760, 120, 'triangle');
      else if (e === 'cpu-point') {
        beep(ctx.settings.sound, 160, 160, 'sawtooth');
        haptic(ctx.settings.vibration, 50);
      } else if (e === 'set') {
        intro = 2.4;
        ctx.onStage?.(Math.min(s.set, RIVALS.length));
        for (let k = 0; k < 3; k++) beep(ctx.settings.sound, 660 * 2 ** (k / 3), 120, 'sine', 0.05);
      }
    }
    for (const p of sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    sparks = sparks.filter((p) => p.life > 0);
    if (s.serveTimer <= 0) {
      trail.unshift({ x: s.ball.x, y: s.ball.y });
      trail.length = Math.min(trail.length, 10);
    } else trail = [];
    if (events.includes('player-point')) ctx.onScore(s.totalPoints);
    if (events.includes('player-point') || events.includes('cpu-point')) status();
    if (events.includes('over')) {
      loop.stop();
      render();
      ctx.onGameOver(s.totalPoints);
    }
  };

  const paddle = (g: CanvasRenderingContext2D, x: number, y: number, w: number, col: string, glow: boolean) => {
    g.shadowColor = col;
    g.shadowBlur = rm() ? 0 : glow ? 22 : 12;
    g.fillStyle = col;
    roundRectPath(g, x - w / 2, y, w, PADDLE_H, PADDLE_H / 2);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(x - w / 2 + 6, y + 2, w - 12, 2);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const r = rivalOf(s.set);
    const ri = Math.min(s.set, RIVALS.length) - 1;
    // Arena: dark court with glowing lines, tinted by the rival.
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b0f24');
    bg.addColorStop(0.5, '#111a3a');
    bg.addColorStop(1, '#0b0f24');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = r.col;
    g.globalAlpha = 0.08;
    g.fillRect(0, 0, W, H / 2);
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(148,163,184,0.25)';
    g.lineWidth = 2;
    g.strokeRect(6, 6, W - 12, H - 12);
    g.setLineDash([14, 12]);
    g.beginPath();
    g.moveTo(10, H / 2);
    g.lineTo(W - 10, H / 2);
    g.stroke();
    g.setLineDash([]);
    g.beginPath();
    g.arc(W / 2, H / 2, 54, 0, Math.PI * 2);
    g.stroke();
    if (flash > 0) {
      g.fillStyle = `rgba(253,224,71,${flash})`;
      g.fillRect(0, 0, W, H);
    }

    // Set score, large and faint.
    g.font = '800 96px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.06)';
    g.fillText(String(s.cpuPoints), W / 2, H / 4);
    g.fillText(String(s.playerPoints), W / 2, (H * 3) / 4);

    paddle(g, s.cpu, CPU_Y, r.width, r.col, false);
    paddle(g, s.player, PLAYER_Y, PADDLE_W, s.smash ? '#fde047' : YOU, s.smash);

    // Ball and trail; a curving ball leaves a bent trail.
    const hot = s.smashing;
    trail.forEach((p, i) => {
      g.globalAlpha = (1 - i / trail.length) * 0.4;
      g.fillStyle = hot ? '#fde047' : '#e2e8f0';
      g.beginPath();
      g.arc(p.x, p.y, BALL_R * (1 - i / 14), 0, Math.PI * 2);
      g.fill();
    });
    g.globalAlpha = 1;
    g.shadowColor = hot ? '#fde047' : '#fff';
    g.shadowBlur = rm() ? 0 : 14;
    g.fillStyle = hot ? '#fef9c3' : '#fff';
    g.beginPath();
    g.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    for (const p of sparks) {
      g.globalAlpha = Math.min(1, p.life * 2.5);
      g.fillStyle = p.col;
      g.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    g.globalAlpha = 1;

    // Names and the smash meter.
    g.font = '700 13px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = r.col;
    g.fillText(S.rivals[ri]!, 14, CPU_Y + 30);
    g.fillStyle = 'rgba(226,232,240,0.6)';
    g.textAlign = 'right';
    g.fillText(S.set(s.set), W - 14, CPU_Y + 30);
    g.textAlign = 'left';
    g.fillStyle = YOU;
    g.fillText(S.you, 14, PLAYER_Y - 16);
    if (s.smash) {
      g.textAlign = 'center';
      g.fillStyle = '#fde047';
      g.font = '900 14px system-ui, sans-serif';
      g.fillText(S.smash, W / 2, PLAYER_Y - 16);
    } else
      for (let k = 0; k < 5; k++) {
        g.fillStyle = k < s.streak ? '#fde047' : 'rgba(255,255,255,0.15)';
        g.fillRect(W - 14 - (5 - k) * 14, PLAYER_Y - 20, 10, 6);
      }

    // Rival intro card.
    if (intro > 0) {
      g.globalAlpha = Math.min(1, intro * 1.5);
      g.fillStyle = 'rgba(11,15,36,0.85)';
      roundRectPath(g, 40, H / 2 - 70, W - 80, 140, 16);
      g.fill();
      g.strokeStyle = r.col;
      g.lineWidth = 2;
      g.stroke();
      g.textAlign = 'center';
      g.fillStyle = 'rgba(226,232,240,0.7)';
      g.font = '700 14px system-ui, sans-serif';
      g.fillText(S.set(s.set), W / 2, H / 2 - 40);
      g.fillStyle = r.col;
      g.font = '900 32px Georgia, serif';
      g.fillText(S.rivals[ri]!, W / 2, H / 2);
      g.fillStyle = '#e2e8f0';
      g.font = '600 14px system-ui, sans-serif';
      g.fillText(S.traits[ri]!, W / 2, H / 2 + 38);
      g.globalAlpha = 1;
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = createPaddleState(Math.random, toDifficulty(ctx.variant()), ctx.stage?.().n);
    trail = [];
    sparks = [];
    intro = 2.2;
    ctx.onScore(0);
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __paddle: () => s });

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
      } else if (a.type === 'pointer') {
        s.target = a.x;
      }
    },
    dispose: () => loop.stop(),
  };
}
