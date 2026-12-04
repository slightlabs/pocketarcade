import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import {
  BALL_R,
  createBrickState,
  H,
  launch,
  PADDLE_H,
  PADDLE_Y,
  stepBricks,
  W,
  type BrickState,
} from './logic';
import { toDifficulty } from '../shared/difficulty';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const ROW_COLORS = [palette.red, palette.orange, palette.amber, palette.cyan, palette.teal, palette.violet];

export default function createBrickBreaker(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  let s: BrickState = createBrickState(toDifficulty(ctx.variant()));
  let lastScore = -1;

  const status = () => ctx.onStatus?.(S.status(s.level, s.lives));

  const update = (dt: number) => {
    const events = stepBricks(s, dt);
    for (const e of events) {
      if (e === 'brick') beep(ctx.settings.sound, 520, 40);
      else if (e === 'paddle') beep(ctx.settings.sound, 330, 40);
      else if (e === 'lost') {
        beep(ctx.settings.sound, 140, 200, 'sawtooth');
        haptic(ctx.settings.vibration, 60);
      }
      else if (e === 'level') beep(ctx.settings.sound, 880, 150, 'triangle');
    }
    if (events.includes('lost') || events.includes('level')) status();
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

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);

    for (const br of s.bricks) {
      g.fillStyle = ROW_COLORS[br.row % ROW_COLORS.length]!;
      g.fillRect(br.x, br.y, br.w, br.h);
      if (br.hp > 1) {
        // Tougher bricks get an inner outline (not color-only).
        g.strokeStyle = palette.bg;
        g.lineWidth = 3;
        g.strokeRect(br.x + 4, br.y + 4, br.w - 8, br.h - 8);
      }
    }

    g.fillStyle = palette.cyan;
    g.fillRect(s.paddleX - s.paddleW / 2, PADDLE_Y, s.paddleW, PADDLE_H);

    g.fillStyle = palette.text;
    g.beginPath();
    g.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
    g.fill();

    if (s.stuck && !s.over) {
      g.fillStyle = palette.muted;
      g.font = '600 18px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.launch, W / 2, PADDLE_Y - 60);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createBrickState(toDifficulty(ctx.variant()));
    lastScore = 0;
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
