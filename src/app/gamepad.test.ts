import { describe, expect, it } from 'vitest';
import { padAction, readPad, stickSpeed, type PadButton } from './gamepad';

const pad = (axes: number[], ...down: number[]) => ({
  axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })),
});
const read = (axes: number[], before: PadButton[] = [], ...down: number[]) => [...readPad(pad(axes, ...down), new Set(before))].sort();

describe('game controllers', () => {
  it('reads the D-pad and buttons', () => {
    expect(read([0, 0], [], 0, 12, 9)).toEqual(['a', 'start', 'up']);
    expect(read([], [])).toEqual([]);
  });

  it('turns the left stick into directions, with diagonals only when both ways are clear', () => {
    expect(read([0.9, 0.2])).toEqual(['right']);
    expect(read([0.95, 0.4])).toEqual(['right']);
    expect(read([-0.7, -0.7])).toEqual(['left', 'up']);
    expect(read([0.3, 0.3])).toEqual([]);
  });

  it('keeps a held direction steady near the threshold', () => {
    expect(read([0.45, 0])).toEqual([]);
    expect(read([0.45, 0], ['right'])).toEqual(['right']);
    expect(read([0.3, 0], ['right'])).toEqual([]);
  });

  it('moves the pointer slowly for small leans and never drifts at rest', () => {
    expect(stickSpeed(0.1, -0.1)).toEqual({ x: 0, y: 0 });
    expect(stickSpeed(1, 0).x).toBeCloseTo(1);
    expect(stickSpeed(0.5, 0).x).toBeLessThan(0.3);
    expect(Math.hypot(...Object.values(stickSpeed(1, 1)))).toBeCloseTo(1);
  });

  it('sends what the keyboard would, with the second controller as WASD', () => {
    expect(padAction('left', true, false, false)).toEqual({ type: 'direction', dir: 'left', pressed: true });
    expect(padAction('left', false, true, false)).toEqual({ type: 'direction', dir: 'left', pressed: false, wasd: true });
    expect(padAction('a', false, false, false)).toEqual({ type: 'primaryUp' });
    expect(padAction('b', true, false, true)).toEqual({ type: 'direction', dir: 'down', pressed: true });
    expect(padAction('b', true, false, false)).toBeNull();
  });
});
