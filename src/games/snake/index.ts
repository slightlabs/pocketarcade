import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { createSnakeState, queueDirection, stepSnake, ticksPerSecond, type SnakeState } from './logic';

export const COLS = 20;
export const ROWS = 20;
export const CELL = 24;
const W = COLS * CELL;
const H = ROWS * CELL;

export default function createSnake(ctx: GameContext): Game {
  const rng = createRng();
  let difficulty = toDifficulty(ctx.variant());
  const fresh = () => createSnakeState(COLS, ROWS, rng, difficulty === 'easy');
  let state: SnakeState = fresh();
  let acc = 0;

  const update = (dt: number) => {
    if (!state.alive) return;
    acc += dt;
    const interval = 1 / ticksPerSecond(state.score, difficulty);
    while (acc >= interval && state.alive) {
      acc -= interval;
      const ev = stepSnake(state, rng);
      if (ev === 'ate') {
        ctx.onScore(state.score);
        beep(ctx.settings.sound, 660, 50);
        haptic(ctx.settings.vibration, 10);
      } else if (ev === 'died' || ev === 'won') {
        beep(ctx.settings.sound, ev === 'won' ? 880 : 110, 250, 'sawtooth');
        loop.stop();
        render();
        ctx.onGameOver(state.score);
        return;
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    // Subtle checkerboard for readability.
    g.fillStyle = palette.grid;
    for (let y = 0; y < ROWS; y++)
      for (let x = (y % 2); x < COLS; x += 2) g.fillRect(x * CELL, y * CELL, CELL, CELL);

    // Easy mode: dashed edges show that the walls wrap around.
    if (state.wrap) {
      g.strokeStyle = palette.muted;
      g.lineWidth = 2;
      g.setLineDash([6, 8]);
      g.strokeRect(1, 1, W - 2, H - 2);
      g.setLineDash([]);
    }

    // Food
    g.fillStyle = palette.amber;
    const f = state.food;
    g.fillRect(f.x * CELL + 5, f.y * CELL + 5, CELL - 10, CELL - 10);

    // Snake
    state.snake.forEach((c, i) => {
      g.fillStyle = i === 0 ? palette.cyan : palette.teal;
      g.fillRect(c.x * CELL + 2, c.y * CELL + 2, CELL - 4, CELL - 4);
    });
    if (!state.alive) {
      const h = state.snake[0]!;
      g.strokeStyle = palette.red;
      g.lineWidth = 3;
      g.strokeRect(h.x * CELL + 2, h.y * CELL + 2, CELL - 4, CELL - 4);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    difficulty = toDifficulty(ctx.variant());
    state = fresh();
    acc = 0;
    ctx.onScore(0);
    ctx.onStatus?.('');
    render();
  };

  reset();

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'direction' && action.pressed) queueDirection(state, action.dir);
    },
    dispose: () => loop.stop(),
  };
}
