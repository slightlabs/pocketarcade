import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { createTapper, drawButton, hit, nextFocus, text, type Btn } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { createTally, PROGRESS_WORDS, recentAverage, skillLine, skills } from '../shared/progress';
import { STRINGS } from './strings';
import { checkTyped, DURATION_S, modeFromVariant, pointsFor, questionAt, solutionText, topicOf, type Mode, type Question } from './logic';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const SHOW_WRONG_S = 1.1;

/** Number pad: 1–9, then erase, 0, clear. */
const PAD_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'C'];
const padBtn = (i: number): Btn => ({ x: 30 + (i % 3) * 118, y: 270 + Math.floor(i / 3) * 90, w: 104, h: 80 });
const PAD = PAD_LABELS.map((_, i) => padBtn(i));
const choiceBtn = (i: number): Btn => ({ x: 30 + (i % 2) * 176, y: 290 + Math.floor(i / 2) * 156, w: 164, h: 140 });
const CHOICES = [0, 1, 2, 3].map(choiceBtn);

const FRACTION = /^(\d+)\/(\d+)$/;

/** Width of a token when drawn: fractions are stacked, so as wide as their longer part. */
function tokenWidth(g: CanvasRenderingContext2D, tok: string, size: number): number {
  const m = FRACTION.exec(tok);
  if (m) {
    g.font = `800 ${Math.round(size * 0.72)}px ${MONO}`;
    return Math.max(g.measureText(m[1]!).width, g.measureText(m[2]!).width) + 8;
  }
  g.font = `800 ${size}px ${MONO}`;
  return g.measureText(tok).width;
}

function drawToken(g: CanvasRenderingContext2D, tok: string, x: number, y: number, size: number, color: string): void {
  const m = FRACTION.exec(tok);
  const w = tokenWidth(g, tok, size);
  if (m) {
    const fs = Math.round(size * 0.72);
    text(g, m[1]!, x + w / 2, y - fs * 0.62, `800 ${fs}px ${MONO}`, color);
    g.fillStyle = color;
    g.fillRect(x + 2, y - 1.5, w - 4, 3);
    text(g, m[2]!, x + w / 2, y + fs * 0.66, `800 ${fs}px ${MONO}`, color);
  } else text(g, tok, x + w / 2, y, `800 ${size}px ${MONO}`, color);
}

/** Draw tokens centred on (cx, y) with a gap between them. */
function drawTokens(g: CanvasRenderingContext2D, toks: string[], cx: number, y: number, size: number, color: string): number {
  const gap = size * 0.35;
  const widths = toks.map((t) => tokenWidth(g, t, size));
  const total = widths.reduce((a, b) => a + b, 0) + gap * (toks.length - 1);
  let x = cx - total / 2;
  toks.forEach((t, i) => {
    drawToken(g, t, x, y, size, t === '?' ? palette.amber : color);
    x += widths[i]! + gap;
  });
  return cx + total / 2;
}

export default function createQuickSums(ctx: GameContext): Game {
  let seed = 0;
  let count = 0;
  let S = pickStrings(STRINGS, ctx.locale());
  let mode: Mode = 'mixed';
  let q: Question;
  let typed = '';
  let time = DURATION_S;
  let correct = 0;
  let streak = 0;
  let bestStreak = 0;
  let score = 0;
  let wrong: { t: number; picked: number } | null = null;
  let flashRight = 0;
  let focus = -1;
  let over = false;
  let tally = createTally();
  let asked = 0; // seconds into the run when the current question appeared
  const tapper = createTapper();

  const status = () => ctx.onStatus?.(S.status(correct, streak));

  const nextQuestion = () => {
    q = questionAt(mode, seed, count++, correct);
    typed = '';
    wrong = null;
    asked = DURATION_S - time;
  };
  const record = (right: boolean) => tally.answer(topicOf(q, mode), right, DURATION_S - time - asked);

  const right = () => {
    record(true);
    score += pointsFor(streak);
    correct++;
    streak++;
    bestStreak = Math.max(bestStreak, streak);
    flashRight = 0.25;
    beep(ctx.settings.sound, 520 + Math.min(streak, 12) * 30, 50, 'triangle');
    ctx.onScore(score);
    status();
    nextQuestion();
  };

  const miss = (picked: number) => {
    record(false);
    streak = 0;
    wrong = { t: SHOW_WRONG_S, picked };
    beep(ctx.settings.sound, 170, 140, 'square');
    haptic(ctx.settings.vibration, 25);
    status();
  };

  const typeDigit = (d: string) => {
    if (wrong || over || q.kind !== 'typed') return;
    if (typed.length >= 5) return;
    typed = typed === '0' ? d : typed + d;
    const verdict = checkTyped(q, typed);
    if (verdict === 'right') right();
    else if (verdict === 'wrong') miss(-1);
    else beep(ctx.settings.sound, 600, 12);
  };

  const pickChoice = (i: number) => {
    if (wrong || over || q.kind !== 'choice') return;
    if (i === q.answer) right();
    else miss(i);
  };

  const pressPad = (i: number) => {
    const label = PAD_LABELS[i]!;
    if (label === '⌫') typed = typed.slice(0, -1);
    else if (label === 'C') typed = '';
    else typeDigit(label);
  };

  const update = (dt: number) => {
    if (over) return;
    if (flashRight > 0) flashRight -= dt;
    if (wrong) {
      wrong.t -= dt;
      if (wrong.t <= 0) nextQuestion();
    }
    time -= dt;
    if (time <= 0) {
      time = 0;
      over = true;
      loop.stop();
      render();
      beep(ctx.settings.sound, 330, 300, 'triangle');
      ctx.onShareText?.(S.share(S.modes[mode], correct, DURATION_S, bestStreak));
      if (ctx.onProgress) {
        const earlier = ctx.history?.() ?? [];
        const W = pickStrings(PROGRESS_WORDS, ctx.locale());
        tally.add('correct', correct);
        tally.add('bestStreak', bestStreak);
        const lines = [W.compare(S.rightAnswers, correct, recentAverage(earlier.map((r) => r.stats.correct ?? 0)))];
        const skill = skillLine(skills([...earlier.slice(-9), { stats: tally.stats }]), W, S.topic);
        if (skill) lines.push(skill);
        ctx.onProgress(tally.stats, lines);
      }
      ctx.onGameOver(score);
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);

    // Time bar; the number keeps it readable without colour.
    const frac = time / DURATION_S;
    g.fillStyle = palette.panel;
    roundRectPath(g, 30, 22, 270, 12, 6);
    g.fill();
    g.fillStyle = time < 10 ? palette.red : palette.cyan;
    roundRectPath(g, 30, 22, Math.max(12, 270 * frac), 12, 6);
    g.fill();
    text(g, `${Math.ceil(time)}s`, 370, 28, `700 18px ${MONO}`, time < 10 ? palette.red : palette.text, 'right');
    text(g, S.correct(correct), 30, 54, `600 14px ${MONO}`, palette.muted, 'left');
    if (streak >= 2) text(g, S.streak(streak, Math.min(streak, 10)), 370, 54, `600 14px ${MONO}`, palette.amber, 'right');

    // Question card.
    g.fillStyle = palette.panel;
    roundRectPath(g, 30, 74, 340, 150, 18);
    g.fill();
    if (flashRight > 0 && !ctx.settings.reducedMotion) {
      g.strokeStyle = `rgba(74,222,128,${flashRight * 4})`;
      g.lineWidth = 3;
      g.stroke();
    }
    if (wrong) {
      g.strokeStyle = palette.red;
      g.lineWidth = 3;
      g.stroke();
    }

    if (q.kind === 'typed') {
      const hasEq = q.text.includes('=');
      const toks = hasEq ? q.text : [...q.text, '='];
      const size = toks.length > 5 ? 34 : 42;
      const end = drawTokens(g, toks, hasEq ? W / 2 : W / 2 - 40, hasEq ? 120 : 149, size, palette.text);
      // Answer box (for "? × 7 = 56" the ? is the answer, so the box sits below).
      const shown = wrong ? String(q.answer) : typed || ' ';
      if (hasEq) {
        g.fillStyle = '#101c3a';
        roundRectPath(g, W / 2 - 60, 160, 120, 50, 10);
        g.fill();
        text(g, `? = ${shown}`, W / 2, 186, `800 26px ${MONO}`, wrong ? '#4ade80' : palette.amber);
      } else {
        g.fillStyle = '#101c3a';
        roundRectPath(g, end + 10, 121, 96, 56, 10);
        g.fill();
        text(g, shown, end + 58, 150, `800 34px ${MONO}`, wrong ? '#4ade80' : palette.amber);
      }
      if (wrong) text(g, S.notQuite(solutionText(q, S.of)), W / 2, 246, '600 16px system-ui, sans-serif', palette.red);
      else text(g, S.typeIt, W / 2, 246, '500 14px system-ui, sans-serif', palette.muted);

      PAD_LABELS.forEach((l, i) => {
        drawButton(g, PAD[i]!, l, { focus: focus === i, font: `800 ${l.length > 1 || l === 'C' || l === '⌫' ? 26 : 32}px ${MONO}`, state: wrong ? 'disabled' : 'normal' });
      });
    } else {
      drawTokens(g, [...q.text.map((tok) => (tok === 'of' ? S.of : tok)), '?'], W / 2, 148, 40, palette.text);
      if (wrong) text(g, S.notQuite(solutionText(q, S.of)), W / 2, 252, '600 16px system-ui, sans-serif', palette.red);
      else text(g, S.pickIt, W / 2, 252, '500 14px system-ui, sans-serif', palette.muted);
      q.options.forEach((o, i) => {
        const b = CHOICES[i]!;
        const state = wrong ? (i === q.answer ? 'good' : i === wrong.picked ? 'bad' : 'disabled') : 'normal';
        drawButton(g, b, '', { state, focus: focus === i, key: String(i + 1) });
        drawTokens(g, [o], b.x + b.w / 2, b.y + b.h / 2, 40, state === 'disabled' ? '#4b5b7c' : palette.text);
      });
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    mode = modeFromVariant(ctx.variant());
    seed = ctx.seed?.() ?? Date.now();
    count = 0;
    time = DURATION_S;
    tally = createTally();
    correct = 0;
    streak = 0;
    bestStreak = 0;
    score = 0;
    over = false;
    focus = -1;
    flashRight = 0;
    tapper.cancel();
    nextQuestion();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __sums?: () => unknown }).__sums = () => ({ q, typed, time, correct, streak, score });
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
      if (over) return;
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        focus = -1;
        if (q.kind === 'typed') {
          const i = PAD.findIndex((b) => hit(b, tap.x, tap.y));
          if (i >= 0) pressPad(i);
        } else {
          const i = CHOICES.findIndex((b) => hit(b, tap.x, tap.y));
          if (i >= 0) pickChoice(i);
        }
      } else if (a.type === 'digit') {
        if (q.kind === 'choice') {
          if (a.value >= 1 && a.value <= 4) pickChoice(a.value - 1);
        } else if (a.erase) typed = typed.slice(0, -1);
        else typeDigit(String(a.value));
      } else if (a.type === 'direction' && a.pressed) {
        const btns = q.kind === 'typed' ? PAD : CHOICES;
        focus = focus < 0 || focus >= btns.length ? 0 : nextFocus(btns, focus, a.dir);
      } else if (a.type === 'primary') {
        if (focus < 0) focus = 0;
        else if (q.kind === 'typed') pressPad(focus);
        else pickChoice(focus);
      }
    },
    dispose: () => loop.stop(),
  };
}
