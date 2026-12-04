import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { toDifficulty } from '../shared/difficulty';
import { beep, haptic } from '../shared/sound';
import { createTapper, drawButton, hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { createTally, PROGRESS_WORDS, recentAverage, skillLine, skills } from '../shared/progress';
import { answer, createRun, makeQuestion, type Figure, type Question, type RunState } from './logic';
import { STRINGS } from './strings';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
/** Each shape has its own colour too, but no rule depends on colour. */
const SHAPE_COLORS = [palette.cyan, palette.amber, palette.violet, palette.red];
const AUTO_NEXT_S = 1.6;

const optBtn = (i: number): Btn => ({ x: 30 + (i % 2) * 176, y: 404 + Math.floor(i / 2) * 112, w: 164, h: 100 });
const NEXT: Btn = { x: 120, y: 566, w: 160, h: 50 };
const OPTIONS = [0, 1, 2, 3].map(optBtn);

function shapePath(g: CanvasRenderingContext2D, shape: number, cx: number, cy: number, r: number): void {
  g.beginPath();
  if (shape === 0) g.arc(cx, cy, r, 0, Math.PI * 2);
  else if (shape === 1) {
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r * 0.95, cy + r * 0.75);
    g.lineTo(cx - r * 0.95, cy + r * 0.75);
  } else if (shape === 2) g.rect(cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64);
  else {
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r * 0.8, cy);
    g.lineTo(cx, cy + r);
    g.lineTo(cx - r * 0.8, cy);
  }
  g.closePath();
}

function drawShape(g: CanvasRenderingContext2D, f: Figure, cx: number, cy: number, r: number): void {
  const color = SHAPE_COLORS[f.shape]!;
  shapePath(g, f.shape, cx, cy, r);
  if (f.fill === 0) {
    g.fillStyle = color;
    g.fill();
  } else if (f.fill === 2) {
    g.save();
    g.clip();
    g.strokeStyle = color;
    g.lineWidth = 2;
    for (let k = -2 * r; k <= 2 * r; k += 5) {
      g.beginPath();
      g.moveTo(cx + k - r, cy + r);
      g.lineTo(cx + k + r, cy - r);
      g.stroke();
    }
    g.restore();
    shapePath(g, f.shape, cx, cy, r);
  }
  g.strokeStyle = color;
  g.lineWidth = 2.5;
  g.stroke();
}

/** Draw a figure (1–3 copies of a shape) centred in a box. */
function drawFigure(g: CanvasRenderingContext2D, f: Figure, x: number, y: number, w: number, h: number): void {
  const r = Math.min(h * 0.3, w / (f.count * 2.6));
  const step = r * 2.5;
  const start = x + w / 2 - ((f.count - 1) * step) / 2;
  for (let k = 0; k < f.count; k++) drawShape(g, f, start + k * step, y + h / 2, r);
}

export default function createPatternSense(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let run: RunState = createRun('normal');
  let q: Question = makeQuestion(rng, run.level, S.rules);
  let tally = createTally();
  let chosen = -1;
  let gained = 0;
  let auto = 0;
  let focus = -1;
  const tapper = createTapper();

  const status = () => ctx.onStatus?.(S.status(run.level, run.lives));

  const nextQuestion = () => {
    if (run.over) {
      loop.stop();
      render();
      if (ctx.onProgress) {
        const earlier = ctx.history?.() ?? [];
        const W = pickStrings(PROGRESS_WORDS, ctx.locale());
        tally.add('level', run.level);
        tally.add('correct', run.correct);
        const lines = [W.compare(S.levelReached, run.level, recentAverage(earlier.map((r) => r.stats.level ?? 0)))];
        const skill = skillLine(skills([...earlier.slice(-9), { stats: tally.stats }], 3), W, (t) => S.topics[t] ?? t);
        if (skill) lines.push(skill);
        ctx.onProgress(tally.stats, lines);
      }
      ctx.onGameOver(run.score);
      return;
    }
    q = makeQuestion(rng, run.level, S.rules);
    chosen = -1;
    auto = 0;
    if (focus >= 0) focus = 0;
  };

  const choose = (i: number) => {
    if (chosen >= 0) return;
    chosen = i;
    const right = i === q.answer;
    tally.answer(q.topic, right);
    const levelBefore = run.level;
    gained = answer(run, right);
    ctx.onScore(run.score);
    status();
    if (right) {
      beep(ctx.settings.sound, run.level > levelBefore ? 880 : 660, 90, 'triangle');
      auto = AUTO_NEXT_S;
    } else {
      beep(ctx.settings.sound, 180, 160, 'square');
      haptic(ctx.settings.vibration, 30);
    }
    if (focus >= 0) focus = 4; // the Next button
  };

  const update = (dt: number) => {
    if (auto > 0) {
      auto -= dt;
      if (auto <= 0) nextQuestion();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);

    text(g, S.level(run.level), 30, 26, `700 15px ${MONO}`, palette.text, 'left');
    text(g, run.streak >= 2 ? S.streak(run.streak) : '', W / 2, 26, `600 14px ${MONO}`, palette.amber);
    text(g, S.lives(run.lives), W - 96, 26, `600 14px ${MONO}`, palette.muted, 'right');
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i < run.lives ? palette.red : '#2a3757';
      const hx = W - 82 + i * 20;
      g.beginPath();
      g.moveTo(hx, 31);
      g.bezierCurveTo(hx - 12, 22, hx - 6, 14, hx, 20);
      g.bezierCurveTo(hx + 6, 14, hx + 12, 22, hx, 31);
      g.fill();
    }

    text(g, q.kind === 'seq' ? S.whatNext : S.whichPiece, W / 2, 62, '700 19px system-ui, sans-serif');

    if (q.kind === 'seq') {
      const n = q.terms.length;
      const bw = 56;
      const gap = 6;
      const x0 = (W - (n * bw + (n - 1) * gap)) / 2;
      q.terms.forEach((v, i) => {
        const last = i === n - 1;
        const b = { x: x0 + i * (bw + gap), y: 180, w: bw, h: 64 };
        const shown = !last || chosen >= 0;
        g.fillStyle = last ? '#101c3a' : palette.panel;
        roundRectPath(g, b.x, b.y, b.w, b.h, 10);
        g.fill();
        if (last) {
          g.strokeStyle = chosen >= 0 ? '#4ade80' : palette.amber;
          g.lineWidth = 2;
          g.setLineDash(chosen >= 0 ? [] : [5, 4]);
          g.stroke();
          g.setLineDash([]);
        }
        const label = shown ? String(v) : '?';
        text(g, label, b.x + bw / 2, b.y + 33, `800 ${label.length >= 4 ? 16 : label.length === 3 ? 19 : 22}px ${MONO}`, last ? palette.amber : palette.text);
      });
    } else {
      const cs = 88;
      const gap = 6;
      const x0 = (W - (3 * cs + 2 * gap)) / 2;
      q.cells.forEach((f, i) => {
        const x = x0 + (i % 3) * (cs + gap);
        const y = 90 + Math.floor(i / 3) * (cs + gap);
        g.fillStyle = i === 8 ? '#101c3a' : palette.panel;
        roundRectPath(g, x, y, cs, cs, 10);
        g.fill();
        if (i === 8 && chosen < 0) {
          g.strokeStyle = palette.amber;
          g.lineWidth = 2;
          g.setLineDash([5, 4]);
          g.stroke();
          g.setLineDash([]);
          text(g, '?', x + cs / 2, y + cs / 2, `800 34px ${MONO}`, palette.amber);
        } else {
          drawFigure(g, f, x + 4, y + 4, cs - 8, cs - 8);
          if (i === 8) {
            g.strokeStyle = '#4ade80';
            g.lineWidth = 2.5;
            roundRectPath(g, x, y, cs, cs, 10);
            g.stroke();
          }
        }
      });
    }

    q.options.forEach((o, i) => {
      const b = optBtn(i);
      const state = chosen < 0 ? 'normal' : i === q.answer ? 'good' : i === chosen ? 'bad' : 'disabled';
      drawButton(g, b, q.kind === 'seq' ? String(o) : '', { state, focus: focus === i && chosen < 0, font: `800 30px ${MONO}`, key: String(i + 1) });
      if (q.kind === 'grid') drawFigure(g, o as Figure, b.x + 12, b.y + 10, b.w - 24, b.h - 20);
      if (chosen >= 0 && (i === q.answer || i === chosen)) {
        text(g, i === q.answer ? '✓' : '✗', b.x + b.w - 14, b.y + 16, '800 18px system-ui, sans-serif', i === q.answer ? '#4ade80' : palette.red);
      }
    });

    if (chosen >= 0) {
      const right = chosen === q.answer;
      g.fillStyle = 'rgba(11,21,48,0.97)';
      roundRectPath(g, 24, 398, 352, 236, 16);
      g.fill();
      g.strokeStyle = right ? '#4ade80' : palette.red;
      g.lineWidth = 2;
      g.stroke();
      text(g, right ? S.correct(gained) : run.over ? S.outOfLives : S.notQuite, W / 2, 428, '800 24px system-ui, sans-serif', right ? '#4ade80' : palette.red);
      g.font = '500 16px system-ui, sans-serif';
      g.fillStyle = palette.text;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let y = 466;
      if (q.kind === 'seq') {
        y = wrapText(g, `${q.terms.slice(0, -1).join(', ')}, ${q.terms[q.terms.length - 1]}`, W / 2, y, 320, 22);
        y += 4;
      }
      wrapText(g, q.explain || S.lookAtRows, W / 2, y, 316, 22);
      drawButton(g, NEXT, run.over ? S.seeScore : S.next, { state: 'selected', focus: focus === 4, font: '700 17px system-ui, sans-serif' });
      if (right && auto > 0) {
        g.fillStyle = palette.cyan;
        g.fillRect(NEXT.x, NEXT.y + NEXT.h + 6, NEXT.w * (auto / AUTO_NEXT_S), 3);
      }
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    tally = createTally();
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    run = createRun(toDifficulty(ctx.variant()));
    q = makeQuestion(rng, run.level, S.rules);
    chosen = -1;
    auto = 0;
    focus = -1;
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __pattern?: () => unknown }).__pattern = () => ({ q, run, chosen });
  }

  const buttons = (): (Btn | null)[] => (chosen >= 0 ? [null, null, null, null, NEXT] : [...OPTIONS, null]);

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
        if (chosen >= 0) {
          if (hit(NEXT, tap.x, tap.y)) nextQuestion();
          return;
        }
        const i = OPTIONS.findIndex((b) => hit(b, tap.x, tap.y));
        if (i >= 0) choose(i);
      } else if (a.type === 'digit') {
        if (chosen < 0 && a.value >= 1 && a.value <= 4) choose(a.value - 1);
      } else if (a.type === 'primary') {
        if (chosen >= 0) nextQuestion();
        else if (focus >= 0) choose(focus);
        else focus = 0;
      } else if (a.type === 'direction' && a.pressed) {
        if (chosen >= 0) focus = 4;
        else focus = focus < 0 ? 0 : nextFocus(buttons(), focus, a.dir);
      }
    },
    dispose: () => loop.stop(),
  };
}
