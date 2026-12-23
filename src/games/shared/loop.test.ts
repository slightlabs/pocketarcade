import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLoop, setGameSpeed } from './loop';

describe('game speed', () => {
  let frame: (now: number) => void = () => {};
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (f: (now: number) => void) => ((frame = f), 1));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.spyOn(performance, 'now').mockReturnValue(0);
  });
  afterEach(() => {
    setGameSpeed(1);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Game seconds that pass in one real second at 60 frames a second. */
  const second = (speed: number) => {
    setGameSpeed(speed);
    let time = 0;
    let frames = 0;
    const loop = createLoop((dt) => (time += dt), () => frames++);
    loop.start();
    for (let i = 1; i <= 60; i++) frame((i * 1000) / 60);
    loop.stop();
    expect(frames).toBe(60); // still drawn smoothly
    return time;
  };

  it('slows the game down without drawing less often', () => {
    expect(second(1)).toBeCloseTo(1, 1);
    expect(second(0.75)).toBeCloseTo(0.75, 1);
    expect(second(0.5)).toBeCloseTo(0.5, 1);
  });
});
