import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawShape } from '../shared/shapes';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { ROUNDS, makeRound, roundPoints, type Round } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 580;
const SX = 12;
const SY = 84;
const SW = 336;
const SH = 316;
const BTN_Y = SY + SH + 24;
const BTN_W = 96;
const btnAt = (k: number): Btn => ({ x: W / 2 - (BTN_W * 3 + 16 * 2) / 2 + k * (BTN_W + 16), y: BTN_Y, w: BTN_W, h: 76 });

export default function createCountUp(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let round: Round = makeRound(level, rng);
  let index = 0;
  let tries = 0;
  /** Wrong choices this round (greyed out). */
  let wrongs = new Set<number>();
  let reveal = false;
  let revealT = 0;
  let shakeT = 0;
  let enterT = 0;
  let score = 0;
  let firstTry = 0;
  let focus = 1;
  let showFocus = false;
  let over = false;

  const status = () => ctx.onStatus?.(S.status(level));

  const next = () => {
    index++;
    if (index >= ROUNDS) {
      over = true;
      loop.stop();
      render();
      ctx.onShareText?.(S.share(firstTry, ROUNDS));
      ctx.onGameOver(score);
      return;
    }
    round = makeRound(level, rng, round.count);
    tries = 0;
    wrongs = new Set();
    reveal = false;
    enterT = 0;
  };

  const answer = (k: number) => {
    if (over || reveal || wrongs.has(k)) return;
    const v = round.choices[k]!;
    tries++;
    if (v === round.count) {
      const pts = roundPoints(level, tries);
      if (tries === 1) firstTry++;
      score += pts;
      ctx.onScore(score);
      reveal = true;
      revealT = 0;
      beep(ctx.settings.sound, 660, 80, 'triangle', 0.045);
      setTimeout(() => beep(ctx.settings.sound, 880, 120, 'triangle', 0.045), 100);
      haptic(ctx.settings.vibration, 20);
    } else {
      wrongs.add(k);
      shakeT = 0.4;
      beep(ctx.settings.sound, 220, 120, 'sine', 0.035);
      if (tries >= 2) {
        reveal = true;
        revealT = 0;
      }
    }
  };

  const update = (dt: number) => {
    if (enterT < 1) enterT = Math.min(1, enterT + dt * (ctx.settings.reducedMotion ? 99 : 3));
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (reveal) {
      revealT += dt;
      // Count the things one by one, then move on.
      const pace = Math.max(0.12, 0.9 / round.count);
      if (revealT > round.count * pace + 0.9) next();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.muted;
    g.font = '700 14px system-ui, sans-serif';
    g.fillText(S.round(Math.min(index + 1, ROUNDS), ROUNDS), 14, 20);
    // Progress dots.
    for (let k = 0; k < ROUNDS; k++) {
      g.fillStyle = k < index ? '#34d399' : k === index ? palette.amber : 'rgba(148,163,184,0.35)';
      g.beginPath();
      g.arc(W - 14 - (ROUNDS - 1 - k) * 14, 20, 4.5, 0, Math.PI * 2);
      g.fill();
    }

    // Question: "How many" + the shape + "?"
    g.font = '800 24px system-ui, sans-serif';
    const q1 = S.howMany;
    const w1 = g.measureText(q1).width;
    const iconS = 34;
    const total = w1 + 10 + iconS + 6 + g.measureText('?').width;
    let x = W / 2 - total / 2;
    g.fillStyle = palette.text;
    g.textAlign = 'left';
    g.fillText(q1, x, 56);
    x += w1 + 10;
    drawShape(g, round.shape, x + iconS / 2, 56, iconS, level === 'hard' ? '#e2e8f0' : round.colour);
    x += iconS + 6;
    g.fillStyle = palette.text;
    g.fillText('?', x, 56);

    // Scene.
    const shake = shakeT > 0 ? Math.sin(shakeT * 60) * 5 * (shakeT / 0.4) : 0;
    g.save();
    g.translate(shake, 0);
    g.fillStyle = '#ecfccb';
    g.beginPath();
    g.roundRect(SX, SY, SW, SH, 16);
    g.fill();
    const [cols, rows] = round.grid;
    const size = Math.min(SW / cols, SH / rows) * 0.72;
    const pace = Math.max(0.12, 0.9 / round.count);
    let n = 0;
    const counted = round.things.map((t) => (t.shape === round.shape ? ++n : 0));
    round.things.forEach((t, k) => {
      const tx = SX + t.x * SW;
      const ty = SY + t.y * SH;
      const pop = Math.min(1, enterT * 1.4 - (k / round.things.length) * 0.4);
      if (pop <= 0) return;
      const sCur = size * (0.6 + 0.4 * Math.max(0, pop));
      const isTarget = t.shape === round.shape;
      const dim = reveal && !isTarget;
      g.globalAlpha = dim ? 0.25 : 1;
      drawShape(g, t.shape, tx, ty, sCur, t.colour);
      g.globalAlpha = 1;
      if (reveal && isTarget && revealT > counted[k]! * pace) {
        g.fillStyle = 'rgba(15,23,42,0.75)';
        g.beginPath();
        g.arc(tx + sCur * 0.42, ty - sCur * 0.42, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#ffffff';
        g.font = '800 13px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(String(counted[k]), tx + sCur * 0.42, ty - sCur * 0.42 + 1);
      }
    });
    g.restore();

    round.choices.forEach((v, k) => {
      const right = reveal && v === round.count;
      drawButton(g, btnAt(k), String(v), {
        state: wrongs.has(k) ? 'bad' : right ? 'good' : 'normal',
        focus: showFocus && focus === k,
        font: '800 36px system-ui, sans-serif',
      });
    });
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    round = makeRound(level, rng);
    index = 0;
    tries = 0;
    wrongs = new Set();
    reveal = false;
    revealT = 0;
    shakeT = 0;
    enterT = 0;
    score = 0;
    firstTry = 0;
    focus = 1;
    showFocus = false;
    over = false;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __count?: () => { round: Round; index: number; reveal: boolean } }).__count = () => ({ round, index, reveal });
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (over) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        showFocus = false;
        for (let k = 0; k < 3; k++) if (hit(btnAt(k), a.x, a.y)) return answer(k);
      } else if (a.type === 'direction' && a.pressed) {
        showFocus = true;
        if (a.dir === 'left') focus = (focus + 2) % 3;
        else if (a.dir === 'right') focus = (focus + 1) % 3;
      } else if (a.type === 'primary') {
        if (!showFocus) showFocus = true;
        else answer(focus);
      } else if (a.type === 'digit') {
        // Typing the number works too (single digits; 0 can't be an answer).
        const k = round.choices.indexOf(a.value);
        if (k >= 0) answer(k);
      }
    },
    dispose: () => loop.stop(),
  };
}
