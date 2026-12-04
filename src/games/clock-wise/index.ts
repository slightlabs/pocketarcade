import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty, type Difficulty } from '../shared/difficulty';
import { createTapper, drawButton, hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { createTally, PROGRESS_WORDS, recentAverage, skillLine, skills } from '../shared/progress';
import { STRINGS } from './strings';
import { digital, handAngles, makeQuestion, pointsFor, QUESTIONS, type ClockQuestion, type Time } from './logic';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const AUTO_NEXT_S = 1.6;
const CX = W / 2;
const CY = 158;
const R = 100;

const OPTIONS: Btn[] = [0, 1, 2, 3].map((i) => ({ x: 30 + (i % 2) * 176, y: 384 + Math.floor(i / 2) * 88, w: 164, h: 76 }));
const NEXT: Btn = { x: 110, y: 570, w: 180, h: 50 };

function drawClock(g: CanvasRenderingContext2D, t: Time) {
  g.fillStyle = '#f1f5f9';
  g.beginPath();
  g.arc(CX, CY, R, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = palette.cyan;
  g.lineWidth = 5;
  g.stroke();
  // Minute ticks, longer every five.
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2;
    const r0 = k % 5 === 0 ? R - 13 : R - 7;
    g.strokeStyle = k % 5 === 0 ? '#334155' : '#94a3b8';
    g.lineWidth = k % 5 === 0 ? 2.5 : 1;
    g.beginPath();
    g.moveTo(CX + Math.sin(a) * r0, CY - Math.cos(a) * r0);
    g.lineTo(CX + Math.sin(a) * (R - 3), CY - Math.cos(a) * (R - 3));
    g.stroke();
  }
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    text(g, String(n), CX + Math.sin(a) * (R - 28), CY - Math.cos(a) * (R - 28) + 1, `700 18px ${MONO}`, '#0f172a');
  }
  const { hour, minute } = handAngles(t);
  const hand = (a: number, len: number, width: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(CX - Math.sin(a) * 10, CY + Math.cos(a) * 10);
    g.lineTo(CX + Math.sin(a) * len, CY - Math.cos(a) * len);
    g.stroke();
  };
  hand(hour, R * 0.5, 8, '#0f172a'); // short, thick: hours
  hand(minute, R * 0.8, 4, '#0d9488'); // long, thin: minutes
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(CX, CY, 6, 0, Math.PI * 2);
  g.fill();
}

export default function createClockWise(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let diff: Difficulty = 'normal';
  let n = 0;
  let q: ClockQuestion = makeQuestion(rng, diff, 0);
  let chosen = -1;
  let score = 0;
  let streak = 0;
  let right = 0;
  let auto = 0;
  let gained = 0;
  let focus = -1;
  let over = false;
  let tally = createTally();
  const tapper = createTapper();

  const status = () => ctx.onStatus?.(S.question(Math.min(n + 1, QUESTIONS), QUESTIONS));

  const finish = () => {
    over = true;
    loop.stop();
    render();
    ctx.onShareText?.(S.share(right, QUESTIONS));
    if (ctx.onProgress) {
      const earlier = ctx.history?.() ?? [];
      const PW = pickStrings(PROGRESS_WORDS, ctx.locale());
      tally.add('correct', right);
      const lines = [PW.compare(S.rightAnswers, right, recentAverage(earlier.map((r) => r.stats.correct ?? 0)))];
      const skill = skillLine(skills([...earlier.slice(-9), { stats: tally.stats }], 3), PW, (t) => S.topics[t] ?? t);
      if (skill) lines.push(skill);
      ctx.onProgress(tally.stats, lines);
    }
    ctx.onGameOver(score);
  };

  const next = () => {
    if (chosen < 0) return;
    n++;
    if (n >= QUESTIONS) return finish();
    q = makeQuestion(rng, diff, n);
    chosen = -1;
    auto = 0;
    if (focus >= 0) focus = 0;
    status();
  };

  const choose = (i: number) => {
    if (chosen >= 0 || over) return;
    chosen = i;
    const ok = i === q.answer;
    tally.answer(q.topic, ok);
    if (ok) {
      gained = pointsFor(streak);
      score += gained;
      streak++;
      right++;
      auto = AUTO_NEXT_S;
      ctx.onScore(score);
      beep(ctx.settings.sound, 660 + Math.min(streak, 8) * 30, 80, 'triangle');
    } else {
      streak = 0;
      beep(ctx.settings.sound, 180, 160, 'square');
      haptic(ctx.settings.vibration, 30);
      if (focus >= 0) focus = 4;
    }
  };

  const update = (dt: number) => {
    if (auto > 0) {
      auto -= dt;
      if (auto <= 0) next();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    text(g, S.question(Math.min(n + 1, QUESTIONS), QUESTIONS), 30, 26, `600 14px ${MONO}`, palette.muted, 'left');
    if (streak >= 2) text(g, S.streak(streak), W - 30, 26, `600 14px ${MONO}`, palette.amber, 'right');
    drawClock(g, q.shown);

    // Question, or the verdict and explanation once answered.
    const ans = q.options[q.answer]!;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (chosen < 0) {
      g.font = '700 19px system-ui, sans-serif';
      g.fillStyle = palette.text;
      wrapText(g, q.add ? S.elapsed(q.shown, q.add) : S.whatTime, W / 2, q.add ? 296 : 310, 330, 24);
    } else {
      const ok = chosen === q.answer;
      text(g, ok ? S.correct(gained) : S.notQuite, W / 2, 284, '800 20px system-ui, sans-serif', ok ? '#4ade80' : palette.red);
      g.font = '500 15px system-ui, sans-serif';
      g.fillStyle = palette.text;
      wrapText(g, q.add ? S.explainElapsed(q.shown, q.add) : S.explainRead(ans), W / 2, 312, 340, 20);
    }

    q.options.forEach((o, i) => {
      const state = chosen < 0 ? 'normal' : i === q.answer ? 'good' : i === chosen ? 'bad' : 'disabled';
      drawButton(g, OPTIONS[i]!, digital(o), { state, focus: focus === i, key: String(i + 1), font: `800 30px ${MONO}` });
    });
    if (chosen >= 0 && chosen !== q.answer) {
      drawButton(g, NEXT, n + 1 >= QUESTIONS ? S.seeScore : S.next, { state: 'selected', focus: focus === 4 });
    } else if (chosen >= 0) {
      g.fillStyle = palette.cyan;
      roundRectPath(g, NEXT.x, NEXT.y + NEXT.h / 2 - 3, NEXT.w * (auto / AUTO_NEXT_S), 6, 3);
      g.fill();
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    diff = toDifficulty(ctx.variant());
    n = 0;
    q = makeQuestion(rng, diff, 0);
    chosen = -1;
    score = 0;
    streak = 0;
    right = 0;
    auto = 0;
    focus = -1;
    over = false;
    tally = createTally();
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __clock?: () => unknown }).__clock = () => ({ q, n, chosen, score });
  }

  const buttons = (): (Btn | null)[] => [...OPTIONS, chosen >= 0 && chosen !== q.answer ? NEXT : null];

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
      if (over) return;
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        focus = -1;
        if (chosen >= 0) {
          if (hit(NEXT, tap.x, tap.y) || chosen === q.answer) next();
          return;
        }
        const i = OPTIONS.findIndex((b) => hit(b, tap.x, tap.y));
        if (i >= 0) choose(i);
      } else if (a.type === 'digit') {
        if (chosen < 0 && a.value >= 1 && a.value <= 4) choose(a.value - 1);
      } else if (a.type === 'direction' && a.pressed) {
        const btns = buttons();
        focus = focus < 0 ? (chosen >= 0 && btns[4] ? 4 : 0) : nextFocus(btns, focus, a.dir);
      } else if (a.type === 'primary') {
        if (chosen >= 0) next();
        else if (focus >= 0 && focus < 4) choose(focus);
        else focus = 0;
      }
    },
    dispose: () => loop.stop(),
  };
}
