/**
 * requestAnimationFrame loop with a fixed simulation time step.
 * Rendering happens once per frame; `update` may run 0..n times per frame so
 * game speed is independent of display refresh rate.
 */
export interface Loop {
  start(): void;
  stop(): void;
  readonly running: boolean;
}

let speed = 1;

/** Slow mode: how fast game time passes compared with real time. The host sets it before a game is created. */
export function setGameSpeed(s: number): void {
  speed = s;
}

export function createLoop(
  update: (dtSeconds: number) => void,
  render: () => void,
  stepSeconds = 1 / 120,
): Loop {
  let raf = 0;
  let last = 0;
  let acc = 0;
  let running = false;
  const maxFrame = 0.25; // avoid spiral of death after a long stall

  const frame = (now: number) => {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, maxFrame);
    last = now;
    acc += dt * speed;
    while (acc >= stepSeconds && running) {
      update(stepSeconds);
      acc -= stepSeconds;
    }
    render();
    if (running) raf = requestAnimationFrame(frame);
  };

  return {
    start() {
      if (running) return;
      running = true;
      acc = 0;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    get running() {
      return running;
    },
  };
}
