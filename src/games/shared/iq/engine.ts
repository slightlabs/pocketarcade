import type { GameContext, GameFactory, InputAction } from '../contract';
import { prepareContext } from '../canvas';
import { dailyRng } from '../daily';
import { pickStrings } from '../i18n';
import { createLoop } from '../loop';
import { createRng } from '../math';
import { beep, haptic } from '../sound';
import { readJSON, writeJSON } from '../../../storage/safeStorage';
import { createUi, H, W, type Ui } from './ui';
import { endlessStep, finalStars, LEVELS, levelSeed, unlockedTo, type Endless } from './rules';

/**
 * The frame around every IQ game: thirty levels with stars, an endless mode,
 * hints, saving and result cards. A game supplies a Trial, one puzzle.
 */

export interface TrialEnv {
  /** 0-based; endless mode can go past the last level. */
  level: number;
  rng: () => number;
  locale: string;
  reducedMotion: boolean;
  beep(freq: number, ms?: number): void;
}
export interface Verdict {
  stars: number;
  /** One sentence explaining the answer. */
  why: string;
}
export interface Trial {
  /** Draw between y = 50 and y = 580 and register tappable areas. */
  render(ui: Ui): void;
  /** Raw input, before the buttons; return true to keep it. */
  input?(a: InputAction): boolean;
  update?(dt: number): void;
  result(): Verdict | null;
  /** Give help; return false if there was none to give. */
  hint?(): boolean;
  restart?(): void;
}
export interface IqSpec {
  id: string;
  theme: { bg: string; panel: string; accent: string; ink: string };
  /** Short teaching cards, shown before the level they are keyed by. */
  words(locale: string): { title: string; tagline: string; tips: Record<number, string> };
  backdrop?(g: CanvasRenderingContext2D, time: number): void;
  /** Use a fresh puzzle on every attempt (when failing gives the answer away). */
  fresh?: boolean;
  /** For children: bigger teaching cards. */
  kids?: boolean;
  make(env: TrialEnv): Trial;
}

const en = {
  level: (n: number) => `Level ${n}`,
  endless: 'Endless',
  endlessLevel: (n: number) => `Endless · level ${n}`,
  hint: '💡 Hint',
  restart: '⟲ Restart',
  next: '▶ Next level',
  retry: '⟲ Try again',
  levels: '☰ Levels',
  gotIt: 'Got it',
  finish: '🏁 Finish',
  great: ['Not this time', 'Solved', 'Well done', 'Brilliant!'],
  hintCost: 'Each hint costs a star',
  over: (n: number) => `You reached level ${n}`,
  best: (n: number) => `Best: level ${n}`,
  locked: 'Solve 5 levels to open Endless',
  status: (s: number) => `★ ${s} of ${LEVELS * 3}`,
  share: (t: string, s: number) => `PocketArcade ${t} · ★ ${s} of ${LEVELS * 3}`,
  done: 'Done',
};
const es: typeof en = {
  level: (n) => `Nivel ${n}`,
  endless: 'Sin fin',
  endlessLevel: (n) => `Sin fin · nivel ${n}`,
  hint: '💡 Pista',
  restart: '⟲ Reiniciar',
  next: '▶ Siguiente nivel',
  retry: '⟲ Otra vez',
  levels: '☰ Niveles',
  gotIt: 'Entendido',
  finish: '🏁 Terminar',
  great: ['Esta vez no', 'Resuelto', 'Bien hecho', '¡Brillante!'],
  hintCost: 'Cada pista cuesta una estrella',
  over: (n) => `Llegaste al nivel ${n}`,
  best: (n) => `Mejor: nivel ${n}`,
  locked: 'Resuelve 5 niveles para abrir Sin fin',
  status: (s) => `★ ${s} de ${LEVELS * 3}`,
  share: (t, s) => `PocketArcade ${t} · ★ ${s} de ${LEVELS * 3}`,
  done: 'Listo',
};
const zh: typeof en = {
  level: (n) => `第 ${n} 关`,
  endless: '无尽模式',
  endlessLevel: (n) => `无尽 · 第 ${n} 级`,
  hint: '💡 提示',
  restart: '⟲ 重来',
  next: '▶ 下一关',
  retry: '⟲ 再试一次',
  levels: '☰ 关卡',
  gotIt: '明白了',
  finish: '🏁 结束',
  great: ['这次没成功', '解开了', '做得好', '太精彩了！'],
  hintCost: '每次提示少一颗星',
  over: (n) => `你到达了第 ${n} 级`,
  best: (n) => `最好：第 ${n} 级`,
  locked: '完成 5 关后开启无尽模式',
  status: (s) => `★ ${s}/${LEVELS * 3}`,
  share: (t, s) => `PocketArcade ${t} · ★ ${s}/${LEVELS * 3}`,
  done: '完成',
};
const STRINGS = { en, es, zh };
/** The level a daily puzzle is set at. */
const DAILY_LEVEL = 14;

type Screen = 'menu' | 'tip' | 'play' | 'card';

export const iqGame =
  (spec: IqSpec): GameFactory =>
  (ctx: GameContext) => {
    const KEY = `${spec.id}:career`;
    const ui = createUi();
    const th = spec.theme;
    let S = pickStrings(STRINGS, ctx.locale());
    let words = spec.words(ctx.locale());
    const stars: number[] = new Array(LEVELS).fill(0);
    let best = 0;
    let screen: Screen = 'menu';
    let level = 0;
    let endless: Endless | null = null;
    let trial: Trial | null = null;
    let hints = 0;
    let verdict: Verdict | null = null;
    let time = 0;
    let cardT = 0;
    let playT = 0;
    let ended = false;
    let seen: number[] = [];
    const tries: Record<number, number> = {};

    const total = () => stars.reduce((a, b) => a + b, 0);
    const points = () => total() * 100 + best * 50;
    const save = () => writeJSON(KEY, { stars, best, seen });
    const report = () => {
      if (ctx.daily) return;
      ctx.onScore(points());
      ctx.onStatus?.(S.status(total()));
    };
    const build = () => {
      const t = (tries[level] = (tries[level] ?? -1) + 1);
      const rng = ctx.daily
        ? dailyRng(ctx.daily, spec.id)
        : endless
          ? createRng((Math.random() * 2 ** 31) | 0)
          : createRng(levelSeed(level, spec.fresh ? t : 0));
      trial = spec.make({
        level,
        rng,
        locale: ctx.locale(),
        reducedMotion: ctx.settings.reducedMotion,
        beep: (f, ms = 60) => beep(ctx.settings.sound, f, ms, 'triangle', 0.04),
      });
      hints = 0;
      playT = 0;
      verdict = null;
    };
    const open = (n: number) => {
      level = n;
      build();
      const tip = words.tips[n];
      screen = !ctx.daily && !endless && tip && !seen.includes(n) ? 'tip' : 'play';
      ui.focusAt(W / 2, H / 2);
    };
    const toMenu = () => {
      endless = null;
      trial = null;
      screen = 'menu';
      report();
      const n = unlockedTo(stars);
      ui.focusAt(40 + (n % 5) * 70, 170 + Math.floor(n / 5) * 62);
    };
    const finish = () => {
      if (ended) return;
      ended = true;
      save();
      ctx.onShareText?.(S.share(words.title, total()));
      loop.stop();
      ctx.onGameOver(points());
    };
    const startEndless = () => {
      endless = { level: 2, run: 0, lives: 3, peak: 2 };
      open(endless.level);
    };
    const judge = (v: Verdict) => {
      verdict = { ...v, stars: finalStars(v.stars, hints) };
      cardT = time;
      screen = 'card';
      ui.focusAt(W / 2, H - 120);
      const n = verdict.stars;
      if (n > 0) [523, 659, 784].slice(0, n).forEach((f, i) => setTimeout(() => beep(ctx.settings.sound, f, 160, 'sine', 0.05), i * 110));
      else beep(ctx.settings.sound, 170, 220, 'triangle', 0.05);
      haptic(ctx.settings.vibration, n > 0 ? [20, 40, 20] : 40);
      if (ctx.daily) return;
      if (endless) {
        endless = endlessStep(endless, spec.kids ? Math.max(2, n) : n);
        best = Math.max(best, endless.peak + 1);
      } else stars[level] = Math.max(stars[level]!, n);
      save();
      report();
    };
    const endDaily = () => {
      if (ended) return;
      ended = true;
      loop.stop();
      const score = verdict!.stars * 100 + Math.max(0, 300 - Math.floor(playT));
      ctx.onScore(score);
      ctx.onShareText?.(`PocketArcade ${words.title} ${ctx.daily} · ${'★'.repeat(verdict!.stars)}${'☆'.repeat(3 - verdict!.stars)}`);
      ctx.onGameOver(score);
    };

    const starRow = (n: number, x: number, y: number, size: number, gap: number) => {
      for (let k = 0; k < 3; k++) ui.text('★', x + (k - 1) * gap, y, size, k < n ? '#facc15' : 'rgba(255,255,255,0.2)');
    };
    const drawMenu = () => {
      ui.text(words.title, W / 2, 40, 30, th.accent, 'center', W - 30, 900);
      ui.para(words.tagline, W / 2, 70, W - 50, 13, th.ink);
      ui.text(S.status(total()), W / 2, 112, 14, '#facc15');
      const upTo = unlockedTo(stars);
      for (let i = 0; i < LEVELS; i++) {
        const x = 12 + (i % 5) * 68;
        const y = 134 + Math.floor(i / 5) * 62;
        const can = i <= upTo;
        const won = stars[i]! > 0;
        ui.g.globalAlpha = can ? 1 : 0.4;
        ui.box(x, y, 60, 54, 10, won ? th.panel : 'rgba(255,255,255,0.07)', i === upTo ? th.accent : undefined, 2);
        ui.text(can ? String(i + 1) : '🔒', x + 30, y + 22, can ? 20 : 14, th.ink, 'center', undefined, 800);
        if (can) starRow(stars[i]!, x + 30, y + 43, 10, 12);
        ui.g.globalAlpha = 1;
        ui.hot(x, y, 60, 54, () => open(i), { off: !can });
      }
      const ready = stars.filter(Boolean).length >= 5;
      ui.btn(12, 516, W - 24, 46, ready ? `∞ ${S.endless}${best ? ` · ${S.best(best)}` : ''}` : S.locked, startEndless, {
        fill: th.accent,
        ink: '#0b1020',
        off: !ready,
      });
      if (total() > 0) ui.btn(110, 580, W - 220, 38, S.finish, finish);
    };
    const drawPlay = () => {
      const { g } = ui;
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(0, 0, W, 44);
      ui.text(ctx.daily ? ctx.daily : endless ? S.endlessLevel(level + 1) : S.level(level + 1), 12, 23, 16, th.accent, 'left', 180, 800);
      if (endless && !spec.kids) ui.text('♥'.repeat(Math.max(0, endless.lives)), 232, 23, 15, '#f87171');
      else if (!ctx.daily) starRow(stars[level]!, 232, 23, 14, 16);
      trial!.render(ui);
      if (!ctx.daily) ui.btn(W - 52, 6, 44, 32, '☰', toMenu, { size: 16 });
      const both = trial!.hint && trial!.restart;
      const w = both ? (W - 30) / 2 : W - 20;
      let x = 10;
      if (trial!.hint) {
        ui.btn(x, 590, w, 42, S.hint, () => {
          if (trial!.hint!()) hints++;
        });
        x += w + 10;
      }
      if (trial!.restart) ui.btn(x, 590, w, 42, S.restart, () => trial!.restart!());
    };
    const drawTip = () => {
      ui.cover();
      const { g } = ui;
      g.fillStyle = 'rgba(0,0,0,0.72)';
      g.fillRect(0, 0, W, H);
      ui.box(22, 180, W - 44, 280, 18, th.panel, th.accent, 2);
      ui.text(words.title, W / 2, 216, 22, th.accent, 'center', W - 70, 900);
      ui.para(words.tips[level]!, W / 2, 254, W - 84, spec.kids ? 17 : 15, th.ink);
      ui.btn(70, 400, W - 140, 46, S.gotIt, () => {
        if (!seen.includes(level)) seen.push(level);
        save();
        screen = 'play';
      }, { fill: th.accent, ink: '#0b1020', size: 16 });
    };
    const drawCard = () => {
      ui.cover();
      const v = verdict!;
      const over = endless && endless.lives <= 0;
      const { g } = ui;
      const y = 330;
      g.globalAlpha = ctx.settings.reducedMotion ? 1 : Math.min(1, (time - cardT) / 0.25);
      ui.box(10, y, W - 20, 300, 18, th.panel, th.accent, 2);
      ui.text(S.great[v.stars]!, W / 2, y + 30, 22, v.stars ? th.accent : '#fca5a5', 'center', undefined, 900);
      starRow(v.stars, W / 2, y + 66, 32, 42);
      ui.para(over ? `${S.over(endless!.peak + 1)}. ${v.why}` : v.why, W / 2, y + 102, W - 60, 13, th.ink);
      g.globalAlpha = 1;
      if (time - cardT < 0.35) return;
      if (ctx.daily) return ui.btn(60, y + 244, W - 120, 44, S.done, endDaily, { fill: th.accent, ink: '#0b1020' });
      const go = { fill: th.accent, ink: '#0b1020', size: 16 };
      if (endless && !over) ui.btn(60, y + 196, W - 120, 44, '▶', () => open(endless!.level), go);
      else if (!endless && v.stars > 0 && level + 1 < LEVELS) ui.btn(60, y + 196, W - 120, 44, S.next, () => open(level + 1), go);
      else if (!endless) ui.btn(60, y + 196, W - 120, 44, S.retry, () => open(level), go);
      else ui.btn(60, y + 196, W - 120, 44, S.endless, startEndless, go);
      ui.btn(60, y + 248, W - 120, 38, S.levels, toMenu);
    };
    const render = () => {
      const g = prepareContext(ctx.canvas, W, H);
      if (!g) return;
      g.imageSmoothingEnabled = true;
      ui.begin(g, time);
      g.fillStyle = th.bg;
      g.fillRect(0, 0, W, H);
      spec.backdrop?.(g, ctx.settings.reducedMotion ? 0 : time);
      if (screen === 'menu') drawMenu();
      else {
        drawPlay();
        if (screen === 'tip') drawTip();
        if (screen === 'card') drawCard();
      }
      ui.end();
    };
    const check = () => {
      if (screen !== 'play') return;
      const v = trial?.result();
      if (v) judge(v);
    };
    const update = (dt: number) => {
      time += dt;
      if (screen !== 'play') return;
      playT += dt;
      trial?.update?.(dt);
      check();
    };
    const loop = createLoop(update, render, 1 / 60);
    const load = () => {
      const s = readJSON<{ stars?: number[]; best?: number; seen?: number[] } | null>(KEY, null);
      if (Array.isArray(s?.stars)) s.stars.slice(0, LEVELS).forEach((v, i) => (stars[i] = Math.max(0, Math.min(3, v | 0))));
      best = Math.max(0, (s?.best ?? 0) | 0);
      seen = Array.isArray(s?.seen) ? s.seen : [];
    };
    load();
    const reset = () => {
      loop.stop();
      S = pickStrings(STRINGS, ctx.locale());
      words = spec.words(ctx.locale());
      ended = false;
      time = 0;
      ctx.onScore(0);
      if (ctx.daily) open(DAILY_LEVEL);
      else toMenu();
      render();
    };
    reset();
    if (import.meta.env.DEV)
      Object.assign(window, {
        __iq: {
          open: (n: number) => {
            endless = null;
            open(n);
            screen = 'play';
          },
          get trial() {
            return trial;
          },
          get screen() {
            return screen;
          },
        },
      });

    return {
      start: () => loop.start(),
      pause: () => loop.stop(),
      resume: () => loop.start(),
      reset,
      resize: render,
      handleInput(a: InputAction) {
        if (!loop.running || ended) return;
        if (screen === 'play' && trial?.input?.(a)) return check();
        ui.input(a);
        check();
      },
      dispose: () => loop.stop(),
    };
  };
