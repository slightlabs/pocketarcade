/**
 * Game controllers. Everything a controller does goes through one of three doors:
 *
 * - while a game runs, the D-pad and left stick send `direction` actions, A sends
 *   `primary`, and so on, exactly as the keyboard does (GamePage registers with usePadGame);
 * - the right stick moves a pointer that A or the right trigger presses, by sending real
 *   pointer events to the page, so games made for touch need nothing of their own;
 * - everywhere else, the D-pad moves the page's focus and A clicks (see padMenu.ts).
 *
 * Nothing runs until a controller connects.
 */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { Direction, InputAction } from '../games/shared/contract';
import { goHome, moveFocus, press } from './padMenu';

/** Buttons by what they mean here, from the "standard" layout. */
export type PadButton = Direction | 'a' | 'b' | 'x' | 'lb' | 'rb' | 'rt' | 'start';

const BUTTONS: [number, PadButton][] = [
  [0, 'a'], [1, 'b'], [2, 'x'], [4, 'lb'], [5, 'rb'], [7, 'rt'], [9, 'start'],
  [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'],
];
/** How far the left stick must lean to count, and to stay counted once it does. */
const LEAN = 0.5;
const KEEP = 0.35;
const DEAD = 0.18;

type PadLike = Pick<Gamepad, 'axes'> & { buttons: readonly { pressed: boolean; value: number }[] };

/** What is held on a controller. `before` steadies a stick that hovers around the threshold. */
export function readPad(pad: PadLike, before: ReadonlySet<PadButton>): Set<PadButton> {
  const held = new Set<PadButton>();
  for (const [i, name] of BUTTONS) {
    const b = pad.buttons[i];
    if (b && (b.pressed || b.value > 0.5)) held.add(name);
  }
  const [x = 0, y = 0] = pad.axes;
  const lean = (v: number, across: number, dir: Direction) => {
    // A diagonal needs both axes well over, so a slightly crooked push is still one direction.
    if (v > (before.has(dir) ? KEEP : LEAN) && v > Math.abs(across) * 0.45) held.add(dir);
  };
  lean(-x, y, 'left');
  lean(x, y, 'right');
  lean(-y, x, 'up');
  lean(y, x, 'down');
  return held;
}

/** Right stick to pointer speed (−1..1 each way): nothing near the middle, gentle for small leans. */
export function stickSpeed(x: number, y: number): { x: number; y: number } {
  const m = Math.hypot(x, y);
  if (m < DEAD) return { x: 0, y: 0 };
  const s = ((Math.min(m, 1) - DEAD) / (1 - DEAD)) ** 2 / m;
  return { x: x * s, y: y * s };
}

/** What a button sends to a running game. The second controller plays as WASD, for games two share. */
export function padAction(button: PadButton, pressed: boolean, second: boolean, twoButtons: boolean): InputAction | null {
  switch (button) {
    case 'up':
    case 'down':
    case 'left':
    case 'right':
      return second ? { type: 'direction', dir: button, pressed, wasd: true } : { type: 'direction', dir: button, pressed };
    case 'a':
      return pressed ? { type: 'primary' } : { type: 'primaryUp' };
    case 'b':
    case 'x':
      // The second action button of jumping games is their 'down' (see input.pad.action2).
      return twoButtons ? { type: 'direction', dir: 'down', pressed } : null;
    case 'lb':
      return pressed ? { type: 'key', key: 'q' } : null;
    case 'rb':
      return pressed ? { type: 'key', key: 'e' } : null;
    default:
      return null;
  }
}

/** What the game screen offers a controller. */
export interface PadGame {
  running(): boolean;
  /** Start button: pause, resume, start or play again. */
  toggle(): void;
  /** B button outside play: true if the game screen dealt with it, false to go home. */
  back(): boolean;
  /** Send to the game. Releases must arrive even while it is paused. */
  input(action: InputAction): void;
  twoButtons: boolean;
  canvas(): HTMLElement | null;
}

let game: PadGame | null = null;

/** The running game takes the controller while the calling component is mounted. */
export function usePadGame(next: PadGame): void {
  const ref = useRef(next);
  useEffect(() => {
    ref.current = next;
  });
  useEffect(() => {
    const mine: PadGame = {
      running: () => ref.current.running(),
      toggle: () => ref.current.toggle(),
      back: () => ref.current.back(),
      input: (a) => ref.current.input(a),
      canvas: () => ref.current.canvas(),
      get twoButtons() {
        return ref.current.twoButtons;
      },
    };
    game = mine;
    return () => {
      if (game === mine) game = null;
    };
  }, []);
}

// ---- Is a controller connected? -----------------------------------------
let connected = 0;
const watchers = new Set<() => void>();
const pads = (): Gamepad[] => (typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []).filter((p): p is Gamepad => !!p?.connected);

/** How many controllers are connected. */
export const usePadCount = (): number =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => connected,
  );

// ---- The pointer ----------------------------------------------------------
/** Not a real pointer's id, and the same one each time so a drag stays one drag. */
const POINTER_ID = 7001;

class PadPointer {
  private x = 0;
  private y = 0;
  private el: HTMLElement | null = null;
  private down = false;
  private target: Element | null = null;

  get shown(): boolean {
    return !!this.el;
  }

  move(dx: number, dy: number, area: DOMRect): void {
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.className = 'pad-pointer';
      this.el.setAttribute('aria-hidden', 'true');
      document.body.append(this.el);
      // Come back where it was, if that is still on the game.
      const inside = this.x >= area.left && this.x <= area.right && this.y >= area.top && this.y <= area.bottom;
      if (!inside) {
        this.x = area.left + area.width / 2;
        this.y = area.top + area.height / 2;
      }
    }
    this.x = Math.min(area.right - 1, Math.max(area.left + 1, this.x + dx));
    this.y = Math.min(area.bottom - 1, Math.max(area.top + 1, this.y + dy));
    this.el.style.transform = `translate(${this.x}px, ${this.y}px)`;
    this.fire('pointermove');
  }

  press(on: boolean): void {
    if (on === this.down) return;
    this.down = on;
    this.el?.classList.toggle('down', on);
    this.fire(on ? 'pointerdown' : 'pointerup');
    if (!on) this.target = null;
  }

  hide(): void {
    this.press(false);
    this.el?.remove();
    this.el = null;
  }

  private fire(type: string): void {
    // A drag keeps going to where it began, like a captured pointer.
    const at = this.target ?? document.elementFromPoint(this.x, this.y);
    if (type === 'pointerdown') this.target = at;
    at?.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: POINTER_ID,
        pointerType: 'mouse',
        isPrimary: true,
        clientX: this.x,
        clientY: this.y,
        buttons: this.down ? 1 : 0,
      }),
    );
  }
}

// ---- The loop ---------------------------------------------------------------
const REPEAT_FIRST = 400;
const REPEAT_NEXT = 130;
const DIRS: readonly PadButton[] = ['up', 'down', 'left', 'right'];

/** Watch for controllers for as long as the app is open. Returns a function that stops. */
export function watchPads(): () => void {
  let raf = 0;
  let last = 0;
  const pointer = new PadPointer();
  const heldBy = new Map<number, Set<PadButton>>();
  /** Buttons whose press went to the game, so their release does too. */
  const inGame = new Map<string, InputAction | null>();
  /** Which button is pressing the pointer. */
  let pressing = '';
  let repeatAt = 0;

  const release = (key: string) => {
    if (pressing === key) {
      pressing = '';
      pointer.press(false);
    }
    const action = inGame.get(key);
    inGame.delete(key);
    if (action) game?.input(action);
  };

  const pressed = (b: PadButton, key: string, second: boolean, now: number) => {
    const root = document.documentElement;
    if (b === 'start' && game) {
      game.toggle();
      return;
    }
    if (game?.running()) {
      if ((b === 'a' || b === 'rt') && pointer.shown) {
        if (!pressing) {
          pressing = key;
          pointer.press(true);
        }
        return;
      }
      if (DIRS.includes(b)) pointer.hide();
      const on = padAction(b, true, second, game.twoButtons);
      if (on) {
        inGame.set(key, padAction(b, false, second, game.twoButtons));
        game.input(on);
      }
      return;
    }
    root.classList.add('pad-nav');
    if (DIRS.includes(b)) {
      moveFocus(b as Direction);
      repeatAt = now + REPEAT_FIRST;
    } else if (b === 'a') press();
    else if (b === 'b' && !game?.back()) goHome();
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const all = pads();
    const active = document.hasFocus();
    const running = !!game?.running();
    if (!running && pointer.shown) pointer.hide();

    all.forEach((pad, order) => {
      const before = heldBy.get(pad.index);
      const held: Set<PadButton> = active ? readPad(pad, before ?? new Set()) : new Set();
      heldBy.set(pad.index, held);
      // The press that wakes a controller only wakes it.
      if (!before) return;
      for (const b of before) if (!held.has(b)) release(`${pad.index}${b}`);
      for (const b of held) if (!before.has(b)) pressed(b, `${pad.index}${b}`, order > 0, now);

      const dir = DIRS.find((d) => held.has(d));
      if (dir && !game?.running() && before.has(dir) && now >= repeatAt) {
        moveFocus(dir as Direction);
        repeatAt = now + REPEAT_NEXT;
      }

      if (!active) return;
      const s = stickSpeed(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
      if (!s.x && !s.y) return;
      const area = game?.running() && game.canvas()?.getBoundingClientRect();
      if (area) {
        const reach = Math.max(area.width, area.height) * 1.6 * dt;
        pointer.move(s.x * reach, s.y * reach, area);
      } else window.scrollBy(0, s.y * 1400 * dt);
    });
  };

  const update = () => {
    const now = pads();
    for (const [index, held] of heldBy) {
      if (now.some((p) => p.index === index)) continue;
      // Unplugged or flat: let go of everything, and don't let the game run on without it.
      for (const b of held) release(`${index}${b}`);
      heldBy.delete(index);
      if (game?.running()) game.toggle();
    }
    if (now.length !== connected) {
      connected = now.length;
      watchers.forEach((f) => f());
    }
    if (connected && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!connected) {
      cancelAnimationFrame(raf);
      raf = 0;
      pointer.hide();
    }
  };
  // Touch, mouse or keys take over from the controller's focus ring.
  const other = (e: Event) => {
    if (e.isTrusted) document.documentElement.classList.remove('pad-nav');
  };

  window.addEventListener('gamepadconnected', update);
  window.addEventListener('gamepaddisconnected', update);
  window.addEventListener('pointerdown', other);
  window.addEventListener('keydown', other);
  update();
  return () => {
    cancelAnimationFrame(raf);
    pointer.hide();
    window.removeEventListener('gamepadconnected', update);
    window.removeEventListener('gamepaddisconnected', update);
    window.removeEventListener('pointerdown', other);
    window.removeEventListener('keydown', other);
  };
}
