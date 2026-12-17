import { describe, expect, it } from 'vitest';
import type { InputAction } from './contract';
import { bindPointer, keyToAction } from './input';

// The node test environment has no DOM: a minimal stand-in for what bindPointer touches.
(globalThis as { Element?: unknown }).Element ??= class {};

function fakeSurface() {
  const handlers: Record<string, (e: unknown) => void> = {};
  const el = {
    addEventListener: (t: string, h: (e: unknown) => void) => (handlers[t] = h),
    removeEventListener: (t: string) => delete handlers[t],
    setPointerCapture: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 200, width: 100, height: 200 }),
  };
  const fire = (type: string, id: number, x: number, y: number) =>
    handlers[type]!({ pointerId: id, clientX: x, clientY: y, pointerType: 'touch', target: null, preventDefault: () => {} });
  return { el: el as unknown as HTMLCanvasElement, fire };
}

describe('bindPointer', () => {
  it('tells WASD from the arrow keys, for two players on one keyboard', () => {
    expect(keyToAction('a', true)).toEqual({ type: 'direction', dir: 'left', pressed: true, wasd: true });
    expect(keyToAction('ArrowLeft', true)).toEqual({ type: 'direction', dir: 'left', pressed: true });
  });

  it('tracks each finger separately in multitouch mode', () => {
    const { el, fire } = fakeSurface();
    const got: InputAction[] = [];
    bindPointer(el, { logicalWidth: 100, logicalHeight: 200, swipe: false, track: true, multitouch: true }, (a) => got.push(a));
    fire('pointerdown', 1, 50, 180); // bottom player
    fire('pointerdown', 2, 50, 20); // top player
    fire('pointerup', 1, 50, 180); // bottom player lifts…
    fire('pointermove', 2, 60, 30); // …and the top player keeps control
    fire('pointermove', 1, 10, 10); // a lifted finger reports nothing
    expect(got).toEqual([
      { type: 'pointer', x: 50, y: 180, phase: 'down', id: 1 },
      { type: 'pointer', x: 50, y: 20, phase: 'down', id: 2 },
      { type: 'pointer', x: 50, y: 180, phase: 'up', id: 1 },
      { type: 'pointer', x: 60, y: 30, phase: 'move', id: 2 },
    ]);
  });

  it('keeps single-pointer behaviour (with a tap) otherwise', () => {
    const { el, fire } = fakeSurface();
    const got: InputAction[] = [];
    bindPointer(el, { logicalWidth: 100, logicalHeight: 200, swipe: false, track: true }, (a) => got.push(a));
    fire('pointerdown', 1, 50, 100);
    fire('pointerup', 1, 50, 100);
    expect(got.map((a) => a.type + ('phase' in a ? `:${a.phase}` : ''))).toEqual(['pointer:down', 'pointer:up', 'primary']);
    expect(got.every((a) => !('id' in a))).toBe(true);
  });
});
