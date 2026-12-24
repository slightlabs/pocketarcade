import type { Direction, InputAction } from './contract';

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  W: 'up',
  s: 'down',
  S: 'down',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
};

export function keyToAction(key: string, pressed: boolean): InputAction | null {
  const dir = KEY_DIRECTIONS[key];
  if (dir) return key.length === 1 ? { type: 'direction', dir, pressed, wasd: true } : { type: 'direction', dir, pressed };
  if (key === ' ') return pressed ? { type: 'primary' } : { type: 'primaryUp' };
  if (/^[0-9]$/.test(key)) return pressed ? { type: 'digit', value: Number(key) } : null;
  if (key === 'q' || key === 'Q' || key === 'e' || key === 'E') {
    return pressed ? { type: 'key', key: key.toLowerCase() as 'q' | 'e' } : null;
  }
  if (key === 'Backspace' || key === 'Delete') return pressed ? { type: 'digit', value: 0, erase: true } : null;
  return null;
}

/** Minimum swipe distance in CSS pixels. */
export const SWIPE_THRESHOLD = 24;

export function swipeDirection(dx: number, dy: number, threshold = SWIPE_THRESHOLD): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export interface PointerBindingOptions {
  logicalWidth: number;
  logicalHeight: number;
  /** Emit swipe directions (Snake). */
  swipe: boolean;
  /** Emit pointer positions (paddle games). */
  track: boolean;
  /** Fire `primary` on touch-down instead of on release (timing games). */
  tapOnDown?: boolean;
  /** Set false to stop a tap on the board from sending `primary`. */
  tap?: boolean;
  /** Only react to touches that start on the canvas itself (grid puzzles). */
  precise?: boolean;
  /**
   * Report every finger: moves and lifts of all touching pointers, each
   * tagged with its `id` (two players on one screen). Implies `track`.
   */
  multitouch?: boolean;
}

/**
 * Attach pointer listeners, translating touches/mouse into InputActions.
 * Listeners go on `surface` (by default the canvas) so players can drag or
 * swipe beside the game without covering it; positions are always reported
 * relative to the canvas. Touches on buttons, links or overlays are ignored.
 * Returns a cleanup function.
 */
export function bindPointer(
  canvas: HTMLCanvasElement,
  opts: PointerBindingOptions,
  emit: (action: InputAction) => void,
  surface: HTMLElement = canvas,
): () => void {
  let start: { x: number; y: number; id: number; swiped: boolean } | null = null;

  const toLogical = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * opts.logicalWidth,
      y: ((e.clientY - r.top) / r.height) * opts.logicalHeight,
    };
  };

  const ignored = (e: PointerEvent) =>
    e.target instanceof Element && !!e.target.closest('button, a, input, select, .overlay');

  const onCanvas = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  };

  const capture = (id: number) => {
    try {
      surface.setPointerCapture?.(id);
    } catch {
      // A controller's pointer (app/gamepad.ts) is not one the browser knows, and can't be captured.
    }
  };

  /** Fingers down, for `multitouch`. */
  const fingers = new Set<number>();

  const down = (e: PointerEvent) => {
    if (ignored(e) || (opts.precise && !onCanvas(e))) return;
    if (opts.multitouch) {
      e.preventDefault();
      capture(e.pointerId);
      fingers.add(e.pointerId);
      emit({ type: 'pointer', ...toLogical(e), phase: 'down', id: e.pointerId });
      return;
    }
    e.preventDefault();
    capture(e.pointerId);
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, swiped: false };
    if (opts.track) emit({ type: 'pointer', ...toLogical(e), phase: 'down' });
    if (opts.tapOnDown) emit({ type: 'primary' });
  };
  const move = (e: PointerEvent) => {
    if (opts.multitouch) {
      if (fingers.has(e.pointerId) || e.pointerType === 'mouse') emit({ type: 'pointer', ...toLogical(e), phase: 'move', id: e.pointerId });
      return;
    }
    if (!start && (ignored(e) || (opts.precise && !onCanvas(e)))) return;
    if (opts.track && (start || e.pointerType === 'mouse')) {
      emit({ type: 'pointer', ...toLogical(e), phase: 'move' });
    }
    if (opts.swipe && start && start.id === e.pointerId) {
      const dir = swipeDirection(e.clientX - start.x, e.clientY - start.y);
      if (dir) {
        emit({ type: 'direction', dir, pressed: true });
        // Re-anchor so a continuous drag can chain turns.
        start = { x: e.clientX, y: e.clientY, id: e.pointerId, swiped: true };
      }
    }
  };
  const up = (e: PointerEvent) => {
    if (opts.multitouch) {
      if (fingers.delete(e.pointerId)) emit({ type: 'pointer', ...toLogical(e), phase: 'up', id: e.pointerId });
      return;
    }
    if (!start || start.id !== e.pointerId) return;
    if (opts.track) emit({ type: 'pointer', ...toLogical(e), phase: 'up' });
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (opts.tap !== false && !opts.tapOnDown && !start.swiped && moved < 10) emit({ type: 'primary' });
    start = null;
  };
  const cancel = (e: PointerEvent) => {
    start = null;
    if (fingers.delete(e.pointerId)) emit({ type: 'pointer', ...toLogical(e), phase: 'up', id: e.pointerId });
  };

  surface.addEventListener('pointerdown', down);
  surface.addEventListener('pointermove', move);
  surface.addEventListener('pointerup', up);
  surface.addEventListener('pointercancel', cancel);
  return () => {
    surface.removeEventListener('pointerdown', down);
    surface.removeEventListener('pointermove', move);
    surface.removeEventListener('pointerup', up);
    surface.removeEventListener('pointercancel', cancel);
  };
}
