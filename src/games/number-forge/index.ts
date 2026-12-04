import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { dailyLabel, dailyRng, parseDay } from '../shared/daily';
import { toDifficulty, type Difficulty } from '../shared/difficulty';
import { beep, haptic } from '../shared/sound';
import { createTapper, drawButton, hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import {
  closest,
  generatePuzzle,
  newRound,
  OPS,
  playForge,
  restart,
  ROUNDS,
  roundPoints,
  solved,
  stepText,
  undo,
  type Op,
  type Round,
} from './logic';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

const TILE_W = 104;
const TILE_H = 72;
const tileBtn = (i: number): Btn => ({ x: 30 + (i % 3) * (TILE_W + 14), y: 206 + Math.floor(i / 3) * (TILE_H + 14), w: TILE_W, h: TILE_H });
const opBtn = (i: number): Btn => ({ x: 30 + i * 88, y: 392, w: 76, h: 60 });
const UNDO: Btn = { x: 30, y: 566, w: 104, h: 50 };
const RESET: Btn = { x: 148, y: 566, w: 104, h: 50 };
const DONE: Btn = { x: 266, y: 566, w: 104, h: 50 };
const NEXT: Btn = { x: 120, y: 470, w: 160, h: 54 };

/** Focus order: six tiles, four operators, then Undo, Restart, Done. */
const BUTTONS: Btn[] = [...[0, 1, 2, 3, 4, 5].map(tileBtn), ...OPS.map((_, i) => opBtn(i)), UNDO, RESET, DONE];

export default function createNumberForge(ctx: GameContext): Game {
  let diff: Difficulty = 'normal';
  let rng = createRng();
  let roundNo = 0;
  let round: Round;
  let results: number[] = [];
  let selected = -1;
  let op: Op | null = null;
  let message = '';
  let banner: { points: number; best: number } | null = null;
  let focus = -1; // -1 until the keyboard is used
  let pop: { slot: number; t: number } | null = null;
  let shake = 0;
  const tapper = createTapper();

  const total = () => results.reduce((a, b) => a + b, 0);
  const status = () => ctx.onStatus?.(`Round ${Math.min(roundNo + 1, ROUNDS)} of ${ROUNDS}`);

  const startRound = () => {
    round = newRound(generatePuzzle(rng, diff));
    selected = -1;
    op = null;
    message = '';
    banner = null;
    status();
  };

  const finishRound = () => {
    const best = closest(round);
    const points = roundPoints(round.puzzle.target, best, diff);
    results.push(points);
    banner = { points, best };
    ctx.onScore(total());
    if (points === 100) {
      beep(ctx.settings.sound, 660, 120, 'triangle');
      haptic(ctx.settings.vibration, 15);
    } else beep(ctx.settings.sound, 330, 120, 'triangle');
  };

  const next = () => {
    if (!banner) return;
    roundNo++;
    if (roundNo >= ROUNDS) {
      banner = null;
      loop.stop();
      render();
      if (ctx.daily) {
        const marks = results.map((p) => (p === 100 ? '🎯' : p > 0 ? '🟨' : '⬛')).join('');
        ctx.onShareText?.(`PocketArcade Number Forge · ${dailyLabel(parseDay(ctx.daily) ?? new Date())}\n${marks}  ${total()}/${ROUNDS * 100}`);
      }
      ctx.onGameOver(total());
      return;
    }
    startRound();
    focus = focus >= 0 ? 0 : -1;
  };

  const tapTile = (i: number) => {
    if (round.tiles[i] == null) return;
    message = '';
    if (selected === i) {
      selected = -1;
      op = null;
    } else if (selected >= 0 && op) {
      const s = playForge(round, selected, op, i);
      if (!s) {
        const a = round.tiles[selected]!;
        const b = round.tiles[i]!;
        message =
          op === '÷'
            ? `${Math.max(a, b)} ÷ ${Math.min(a, b)} isn't a whole number`
            : `${Math.max(a, b)} − ${Math.min(a, b)} would leave nothing`;
        shake = 0.3;
        beep(ctx.settings.sound, 160, 90, 'square');
        return;
      }
      beep(ctx.settings.sound, 440 + Math.min(400, s.result), 50, 'triangle');
      pop = { slot: i, t: 0.2 };
      selected = -1;
      op = null;
      if (solved(round)) finishRound();
    } else {
      selected = i;
      beep(ctx.settings.sound, 520, 20);
    }
  };

  const tapOp = (k: number) => {
    if (selected < 0) {
      message = 'Pick a number first';
      return;
    }
    op = op === OPS[k] ? null : OPS[k]!;
    message = '';
    beep(ctx.settings.sound, 600, 20);
  };

  const press = (i: number) => {
    if (banner) return;
    if (i < 6) tapTile(i);
    else if (i < 10) tapOp(i - 6);
    else if (i === 10) {
      if (undo(round)) beep(ctx.settings.sound, 300, 40, 'triangle');
      selected = -1;
      op = null;
      message = '';
    } else if (i === 11) {
      restart(round);
      selected = -1;
      op = null;
      message = '';
    } else finishRound();
  };

  const update = (dt: number) => {
    if (pop) {
      pop.t -= dt;
      if (pop.t <= 0) pop = null;
    }
    if (shake > 0) shake = Math.max(0, shake - dt);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    const t = round.puzzle.target;

    text(g, ctx.daily ? `Daily · round ${roundNo + 1} of ${ROUNDS}` : `Round ${Math.min(roundNo + 1, ROUNDS)} of ${ROUNDS}`, 30, 30, `600 14px ${MONO}`, palette.muted, 'left');
    for (let i = 0; i < ROUNDS; i++) {
      const r = results[i];
      g.fillStyle = r === undefined ? palette.panel : r === 100 ? palette.cyan : r > 0 ? palette.amber : '#33415f';
      g.beginPath();
      g.arc(296 + i * 18, 30, 6, 0, Math.PI * 2);
      g.fill();
    }

    // Target card.
    g.fillStyle = palette.panel;
    roundRectPath(g, 30, 52, 340, 104, 16);
    g.fill();
    text(g, 'TARGET', W / 2, 74, `700 13px ${MONO}`, palette.muted);
    text(g, String(t), W / 2, 116, `800 52px ${MONO}`, palette.amber);
    const best = closest(round);
    const away = Math.abs(best - t);
    text(g, away === 0 ? 'Bullseye!' : `Closest so far: ${best} (${away} away)`, W / 2, 182, '600 15px system-ui, sans-serif', away === 0 ? palette.cyan : palette.muted);

    const dx = shake > 0 && !ctx.settings.reducedMotion ? Math.sin(shake * 60) * 4 : 0;
    round.tiles.forEach((v, i) => {
      const b = tileBtn(i);
      const box = i === selected ? { ...b, x: b.x + dx } : b;
      if (v == null) {
        g.strokeStyle = 'rgba(138,155,189,0.18)';
        g.setLineDash([5, 5]);
        g.lineWidth = 1.5;
        roundRectPath(g, b.x, b.y, b.w, b.h, 12);
        g.stroke();
        g.setLineDash([]);
        if (focus === i) drawButton(g, b, '', { focus: true, state: 'disabled' });
        return;
      }
      const grow = pop?.slot === i && !ctx.settings.reducedMotion ? 1 + 0.1 * Math.sin((pop.t / 0.2) * Math.PI) : 1;
      const sb = { x: box.x - (b.w * (grow - 1)) / 2, y: box.y - (b.h * (grow - 1)) / 2, w: b.w * grow, h: b.h * grow };
      drawButton(g, sb, String(v), {
        state: i === selected ? 'selected' : v === t ? 'good' : 'normal',
        focus: focus === i,
        font: `800 ${v >= 1000 ? 24 : 30}px ${MONO}`,
        key: String(i + 1),
      });
    });

    OPS.forEach((o, k) => {
      drawButton(g, opBtn(k), o, {
        state: selected < 0 ? 'disabled' : op === o ? 'selected' : 'normal',
        focus: focus === 6 + k,
        font: `800 30px ${MONO}`,
      });
    });

    // What happened so far this round.
    g.font = '600 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (message) {
      text(g, message, W / 2, 482, '600 15px system-ui, sans-serif', palette.red);
    } else if (selected >= 0) {
      text(g, op ? `${round.tiles[selected]} ${op} … now pick another number` : `${round.tiles[selected]} … now pick + − × or ÷`, W / 2, 482, '600 15px system-ui, sans-serif', palette.text);
    } else if (!round.history.length) {
      text(g, 'Tap a number, an operation, then another number', W / 2, 482, '500 14px system-ui, sans-serif', palette.muted);
    }
    const log = round.history.slice(-3).map((h) => stepText(h.step));
    log.forEach((l, k) => text(g, l, W / 2, 510 + k * 18, `500 14px ${MONO}`, palette.muted));

    drawButton(g, UNDO, '↶ Undo', { state: round.history.length ? 'normal' : 'disabled', focus: focus === 10, font: '700 16px system-ui, sans-serif' });
    drawButton(g, RESET, '⟲ Restart', { state: round.history.length ? 'normal' : 'disabled', focus: focus === 11, font: '700 16px system-ui, sans-serif' });
    drawButton(g, DONE, 'Done ✓', { focus: focus === 12, font: '700 16px system-ui, sans-serif' });

    if (banner) {
      g.fillStyle = 'rgba(11,21,48,0.88)';
      g.fillRect(0, 0, W, H);
      g.fillStyle = palette.panel;
      roundRectPath(g, 24, 150, 352, 400, 18);
      g.fill();
      const exact = banner.points === 100;
      text(g, exact ? 'Bullseye!' : `${banner.best} — ${Math.abs(banner.best - t)} away`, W / 2, 196, '800 28px system-ui, sans-serif', exact ? palette.cyan : palette.amber);
      text(g, `+${banner.points} points`, W / 2, 236, `700 20px ${MONO}`, palette.text);
      text(g, exact ? 'Your way:' : 'One way to make ' + t + ':', W / 2, 284, '600 15px system-ui, sans-serif', palette.muted);
      const steps = exact ? round.history.map((h) => h.step) : round.puzzle.solution;
      g.font = `600 17px ${MONO}`;
      g.fillStyle = palette.text;
      g.textAlign = 'center';
      let y = 314;
      for (const s of steps.slice(0, 5)) {
        y = wrapText(g, stepText(s), W / 2, y, 320, 26);
      }
      drawButton(g, NEXT, roundNo + 1 >= ROUNDS ? 'Finish' : 'Next round', { state: 'selected', focus: focus >= 0, font: '700 18px system-ui, sans-serif' });
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    diff = ctx.daily ? 'normal' : toDifficulty(ctx.variant());
    rng = ctx.daily ? dailyRng(ctx.daily, 'number-forge') : createRng();
    roundNo = 0;
    results = [];
    focus = -1;
    tapper.cancel();
    startRound();
    ctx.onScore(0);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __forge?: () => unknown }).__forge = () => ({ round, roundNo, results, banner });
  }

  return {
    start: () => loop.start(),
    pause: () => {
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        focus = -1;
        if (banner) {
          if (hit(NEXT, tap.x, tap.y)) next();
          return;
        }
        const i = BUTTONS.findIndex((b) => hit(b, tap.x, tap.y));
        if (i >= 0) press(i);
        return;
      }
      if (a.type === 'direction') {
        if (!a.pressed || banner) return;
        focus = focus < 0 ? 0 : nextFocus(BUTTONS, focus, a.dir);
        return;
      }
      if (a.type === 'primary') {
        if (banner) next();
        else if (focus >= 0) press(focus);
        else focus = 0;
        return;
      }
      if (a.type === 'digit') {
        if (banner) return;
        if (a.value >= 1 && a.value <= 6) press(a.value - 1);
        else if (a.value === 0) press(10);
      }
    },
    dispose: () => loop.stop(),
  };
}
