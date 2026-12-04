import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import {
  BALL_R,
  CPU_Y,
  createPongState,
  H,
  PADDLE_H,
  PADDLE_W,
  PLAYER_Y,
  stepPong,
  W,
  type PongState,
} from './logic';
import { toDifficulty } from '../shared/difficulty';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export default function createPong(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  let s: PongState = createPongState(Math.random, toDifficulty(ctx.variant()));

  const status = () => ctx.onStatus?.(S.status(s.set, s.playerPoints, s.cpuPoints));

  const update = (dt: number) => {
    const events = stepPong(s, dt);
    for (const e of events) {
      if (e === 'paddle') beep(ctx.settings.sound, 440, 40);
      else if (e === 'wall') beep(ctx.settings.sound, 300, 30);
      else if (e === 'player-point') beep(ctx.settings.sound, 760, 120, 'triangle');
      else if (e === 'cpu-point') {
        beep(ctx.settings.sound, 160, 160, 'sawtooth');
        haptic(ctx.settings.vibration, 50);
      }
    }
    if (events.includes('player-point')) ctx.onScore(s.totalPoints);
    if (events.includes('player-point') || events.includes('cpu-point')) status();
    if (events.includes('over')) {
      loop.stop();
      render();
      ctx.onGameOver(s.totalPoints);
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);

    // Centre line
    g.fillStyle = palette.panel;
    for (let x = 8; x < W; x += 28) g.fillRect(x, H / 2 - 2, 16, 4);

    // Set score, large and faint
    g.fillStyle = palette.grid;
    g.font = '700 96px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(s.cpuPoints), W / 2, H / 4);
    g.fillText(String(s.playerPoints), W / 2, (H * 3) / 4);

    g.fillStyle = palette.amber;
    g.fillRect(s.cpu - PADDLE_W / 2, CPU_Y, PADDLE_W, PADDLE_H);
    g.fillStyle = palette.cyan;
    g.fillRect(s.player - PADDLE_W / 2, PLAYER_Y, PADDLE_W, PADDLE_H);

    g.fillStyle = palette.text;
    g.beginPath();
    g.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
    g.fill();

    g.font = '600 14px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.textAlign = 'left';
    g.fillText('CPU', 10, CPU_Y + 6);
    g.fillText(S.you, 10, PLAYER_Y + 6);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createPongState(Math.random, toDifficulty(ctx.variant()));
    ctx.onScore(0);
    status();
    render();
  };
  reset();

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
