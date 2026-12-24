import { describe, expect, it } from 'vitest';
import { createRng } from './math';
import { toDifficulty } from './difficulty';
import { createSnakeState, stepSnake, ticksPerSecond } from '../snake/logic';
import { baseSpeed, createBrickState } from '../brick-breaker/logic';
import { createPaddleState, strength } from '../paddle-tour/logic';

describe('difficulty levels', () => {
  it('parses unknown variants as normal', () => {
    expect(toDifficulty('easy')).toBe('easy');
    expect(toDifficulty('hard')).toBe('hard');
    expect(toDifficulty('')).toBe('normal');
    expect(toDifficulty('4')).toBe('normal');
  });

  it('snake: easy is slower, hard faster, normal unchanged', () => {
    for (const score of [0, 100, 500]) {
      expect(ticksPerSecond(score, 'easy')).toBeLessThan(ticksPerSecond(score, 'normal'));
      expect(ticksPerSecond(score, 'hard')).toBeGreaterThan(ticksPerSecond(score, 'normal'));
    }
    expect(ticksPerSecond(0)).toBe(7);
  });

  it('snake: easy wraps around the edges instead of dying', () => {
    const s = createSnakeState(10, 10, createRng(1), true);
    s.food = { x: 0, y: 0 };
    for (let i = 0; i < 5; i++) expect(stepSnake(s, createRng(2))).not.toBe('died');
    expect(s.snake[0]).toEqual({ x: 0, y: 5 });
    const normal = createSnakeState(10, 10, createRng(1));
    normal.food = { x: 0, y: 0 };
    const events = Array.from({ length: 5 }, () => stepSnake(normal, createRng(2)));
    expect(events).toContain('died');
  });

  it('brick breaker: lives, paddle and speed follow the level', () => {
    const [easy, normal, hard] = (['easy', 'normal', 'hard'] as const).map((d) => createBrickState(d));
    expect([easy!.lives, normal!.lives, hard!.lives]).toEqual([5, 3, 2]);
    expect(easy!.paddleW).toBeGreaterThan(normal!.paddleW);
    expect(hard!.paddleW).toBeLessThan(normal!.paddleW);
    expect(baseSpeed(1, 'easy')).toBeLessThan(baseSpeed(1));
    expect(baseSpeed(1, 'hard')).toBeGreaterThan(baseSpeed(1));
    expect(createBrickState().lives).toBe(3);
  });

  it('paddle tour: hard starts where normal is two sets in; easy below', () => {
    const rng = createRng(3);
    expect(strength(createPaddleState(rng, 'normal'))).toBe(1);
    expect(strength(createPaddleState(rng, 'hard'))).toBe(3);
    expect(strength(createPaddleState(rng, 'easy'))).toBeLessThan(1);
  });
});
