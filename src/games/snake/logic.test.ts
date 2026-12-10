import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { createSnakeState, placeFood, POINTS_PER_FOOD, queueDirection, stepSnake } from './logic';

describe('snake logic', () => {
  it('starts with three segments moving right', () => {
    const s = createSnakeState(10, 10, createRng(1));
    expect(s.snake).toHaveLength(3);
    expect(s.dir).toBe('right');
    expect(s.alive).toBe(true);
  });

  it('ignores reversing direction', () => {
    const s = createSnakeState(10, 10, createRng(1));
    queueDirection(s, 'left');
    expect(s.queue).toEqual([]);
    queueDirection(s, 'up');
    queueDirection(s, 'down'); // reverse of queued 'up'
    expect(s.queue).toEqual(['up']);
  });

  it('eats food, grows and scores', () => {
    const rng = createRng(2);
    const s = createSnakeState(10, 10, rng);
    const head = s.snake[0]!;
    s.food = { x: head.x + 1, y: head.y };
    expect(stepSnake(s, rng)).toBe('ate');
    expect(s.score).toBe(POINTS_PER_FOOD);
    stepSnake(s, rng);
    expect(s.snake).toHaveLength(4);
  });

  it('dies on hitting a wall', () => {
    const rng = createRng(3);
    const s = createSnakeState(6, 6, rng);
    s.food = { x: 0, y: 0 };
    let ev = 'moved';
    for (let i = 0; i < 10 && ev !== 'died'; i++) ev = stepSnake(s, rng);
    expect(ev).toBe('died');
    expect(s.alive).toBe(false);
  });

  it('dies on hitting itself', () => {
    const rng = createRng(4);
    const s = createSnakeState(10, 10, rng);
    s.snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
      { x: 6, y: 6 },
    ];
    s.food = { x: 0, y: 0 };
    s.dir = 'up';
    queueDirection(s, 'left');
    stepSnake(s, rng); // moves to (4,5)? no: head (5,5) -> left -> (4,5) which is body
    expect(s.alive).toBe(false);
  });

  it('never places food on the snake', () => {
    const rng = createRng(5);
    const s = createSnakeState(4, 1, rng);
    s.snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ];
    expect(placeFood(s, rng)).toEqual({ x: 3, y: 0 });
  });
});

describe('snake journey', () => {
  it('every garden starts clear, keeps the apples reachable and gets harder', async () => {
    const { createStageState, stageOf, STAGES } = await import('./logic');
    for (let i = 0; i < STAGES; i++) {
      const st = createStageState(i, createRng(i + 1));
      const { walls } = stageOf(i);
      for (const c of st.snake) expect(walls.has(c.y * 20 + c.x), `garden ${i + 1} start`).toBe(false);
      for (let x = 6; x <= 9; x++) expect(walls.has(17 * 20 + x), `garden ${i + 1} runway`).toBe(false);
      // Every open cell is reachable from the start.
      const seen = new Set([17 * 20 + 5]);
      const todo = [17 * 20 + 5];
      while (todo.length) {
        const c = todo.pop()!;
        const x = c % 20;
        const y = Math.floor(c / 20);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx;
          const ny = y + dy;
          const n = ny * 20 + nx;
          if (nx < 0 || ny < 0 || nx >= 20 || ny >= 20 || walls.has(n) || seen.has(n)) continue;
          seen.add(n);
          todo.push(n);
        }
      }
      expect(seen.size, `garden ${i + 1} connected`).toBe(400 - walls.size);
      expect(walls.has(st.food.y * 20 + st.food.x)).toBe(false);
    }
    expect(stageOf(STAGES - 1).speed).toBeGreaterThan(stageOf(0).speed);
    expect(stageOf(STAGES - 1).target).toBeGreaterThan(stageOf(0).target);
  });

  it('walls kill, quick eats build a combo, and the fifth apple brings a bonus', async () => {
    const { createStageState, tickClocks } = await import('./logic');
    const rng = createRng(3);
    const s = createSnakeState(10, 10, rng);
    s.walls.add(s.snake[0]!.y * 10 + s.snake[0]!.x + 1);
    expect(stepSnake(s, rng)).toBe('died');

    const c = createSnakeState(20, 20, rng);
    for (let k = 0; k < 3; k++) {
      const h = c.snake[0]!;
      c.food = { x: h.x + 1, y: h.y };
      expect(stepSnake(c, rng)).toBe('ate');
      tickClocks(c, 0.5, rng, true);
    }
    expect(c.combo).toBe(3);
    expect(c.score).toBe(POINTS_PER_FOOD * (1 + 2 + 3));
    tickClocks(c, 4, rng, true);
    expect(c.combo).toBe(1);

    const j = createStageState(0, rng);
    j.eaten = 5;
    tickClocks(j, 0.1, rng, true);
    expect(j.bonus).not.toBeNull();
    j.bonus!.life = 0.05;
    tickClocks(j, 0.1, rng, true);
    expect(j.bonus).toBeNull(); // one bonus per fifth apple
    j.bonus = { x: j.snake[0]!.x + 1, y: j.snake[0]!.y, kind: 'berry', life: 5 };
    expect(stepSnake(j, rng)).toBe('bonus');
    expect(j.slow).toBe(5);
  });

  it('stars follow the par time', async () => {
    const { starsFor } = await import('./logic');
    expect(starsFor(30, 40)).toBe(3);
    expect(starsFor(55, 40)).toBe(2);
    expect(starsFor(90, 40)).toBe(1);
  });
});
