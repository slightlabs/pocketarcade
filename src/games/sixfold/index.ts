import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { prepareContext } from '../shared/canvas';
import { dailyRng } from '../shared/daily';
import { pickStrings } from '../shared/i18n';
import { createLoop } from '../shared/loop';
import { createRng } from '../shared/math';
import { beep } from '../shared/sound';
import type { IqSpec, Trial, Verdict } from '../shared/iq/engine';
import { createUi, H, W } from '../shared/iq/ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { levelOf, overall, planRun, profile, SKILLS, weakest, type Step } from './logic';
import { COLORS, GAMES, TIMED } from './skills';
import { STRINGS } from './strings';

const KEY = 'sixfold:runs';
const BG = '#151233';
const PANEL = '#2a2456';
const ACCENT = '#f0abfc';

type Screen = 'menu' | 'brief' | 'play' | 'card' | 'results';
interface Saved {
  /** Profiles of finished tests, oldest first. */
  runs: number[][];
  /** The test in progress. */
  seed?: number;
  stars?: number[];
  /** Leave out the puzzles with a time limit. */
  calm?: boolean;
}

export default function createSixfold(ctx: GameContext): GameApi {
  const ui = createUi();
  let S = pickStrings(STRINGS, ctx.locale());
  let saved: Saved = { runs: [] };
  let seed = 0;
  let steps: Step[] = [];
  let stars: number[] = [];
  let screen: Screen = 'menu';
  let trial: Trial | null = null;
  let verdict: Verdict | null = null;
  let time = 0;
  let cardT = 0;
  let ended = false;

  const save = () => {
    if (!ctx.daily) writeJSON(KEY, saved);
  };
  const specAt = (i: number): IqSpec => {
    const s = steps[i]!;
    const list = GAMES[SKILLS[s.skill]!].filter((q) => !saved.calm || ctx.daily || !TIMED.has(q.id));
    return list[s.game % list.length]!;
  };
  const i = () => stars.length;
  const begin = (from: number, done: number[] = []) => {
    seed = from;
    const rng = ctx.daily ? dailyRng(ctx.daily, 'sixfold') : createRng(seed);
    steps = planRun(rng, ctx.daily ? 1 : 2);
    stars = [...done];
  };
  const brief = () => {
    screen = 'brief';
    ui.focusAt(W / 2, 480);
  };
  const play = () => {
    const spec = specAt(i());
    const n = i();
    trial = spec.make({
      level: levelOf(steps, stars, n),
      rng: ctx.daily ? dailyRng(ctx.daily, `sixfold-${n}`) : createRng(seed + n * 7919 + 1),
      locale: ctx.locale(),
      reducedMotion: ctx.settings.reducedMotion,
      beep: (f, ms = 60) => beep(ctx.settings.sound, f, ms, 'triangle', 0.04),
    });
    verdict = null;
    screen = 'play';
  };
  const judge = (v: Verdict) => {
    verdict = v;
    stars.push(v.stars);
    cardT = time;
    screen = 'card';
    ui.focusAt(W / 2, 560);
    beep(ctx.settings.sound, v.stars ? 620 : 200, 160, 'sine', 0.05);
    ctx.onScore(overall(profile(steps, stars)));
    ctx.onStatus?.(S.step(i(), steps.length));
    if (ctx.daily) return;
    saved.seed = seed;
    saved.stars = [...stars];
    save();
  };
  const next = () => {
    if (i() < steps.length) return brief();
    screen = 'results';
    if (ctx.daily) return;
    saved.runs = [...saved.runs, profile(steps, stars).map((v) => v ?? 0)].slice(-20);
    delete saved.seed;
    delete saved.stars;
    save();
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    const n = overall(profile(steps, stars));
    loop.stop();
    ctx.onShareText?.(S.share(n));
    ctx.onScore(n);
    ctx.onGameOver(n);
  };

  /** Six spokes, one per skill; the filled shape is the profile. */
  const wheel = (cx: number, cy: number, r: number, p: (number | null)[], before?: number[]) => {
    const { g } = ui;
    const at = (k: number, v: number): [number, number] => {
      const a = -Math.PI / 2 + (k * Math.PI) / 3;
      return [cx + Math.cos(a) * r * v, cy + Math.sin(a) * r * v];
    };
    const ring = (f: (k: number) => number) => {
      g.beginPath();
      for (let k = 0; k < 6; k++) g.lineTo(...at(k, f(k)));
      g.closePath();
    };
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    for (const v of [0.25, 0.5, 0.75, 1]) {
      ring(() => v);
      g.stroke();
    }
    if (before) {
      ring((k) => Math.max(0.04, before[k]! / 100));
      g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.setLineDash([4, 4]);
      g.stroke();
      g.setLineDash([]);
    }
    if (p.some((v) => v !== null)) {
      ring((k) => Math.max(0.04, (p[k] ?? 0) / 100));
      g.fillStyle = 'rgba(240,171,252,0.35)';
      g.fill();
      g.strokeStyle = ACCENT;
      g.lineWidth = 2.5;
      g.stroke();
    }
    SKILLS.forEach((s, k) => {
      const [x, y] = at(k, 1.2);
      ui.text(S.skills[s], x, y - (p[k] === null ? 0 : 7), 12, COLORS[s], 'center', undefined, 800);
      if (p[k] !== null) ui.text(String(p[k]), x, y + 9, 14, '#fff', 'center', undefined, 900);
    });
  };
  const go = { fill: ACCENT, ink: '#1e0a2e', size: 16 };
  const drawMenu = () => {
    ui.text(S.title, W / 2, 48, 34, ACCENT, 'center', undefined, 900);
    if (ctx.daily) {
      ui.text(S.daily(ctx.daily), W / 2, 88, 15, '#f5d0fe');
      steps.forEach((s, k) => {
        const sk = SKILLS[s.skill]!;
        ui.box(30, 120 + k * 62, W - 60, 52, 12, PANEL);
        ui.text(S.skills[sk], 48, 146 + k * 62, 15, COLORS[sk], 'left', undefined, 800);
        ui.text(specAt(k).words(ctx.locale()).title, W - 48, 146 + k * 62, 14, '#fff', 'right');
      });
      ui.btn(40, 520, W - 80, 52, S.begin, brief, go);
      return;
    }
    ui.para(S.tagline, W / 2, 84, W - 60, 13, '#f5d0fe');
    const last = saved.runs[saved.runs.length - 1];
    wheel(W / 2, 285, 112, last ?? SKILLS.map(() => null), saved.runs[saved.runs.length - 2]);
    if (last) ui.text(S.overall(overall(last)), W / 2, 446, 15, '#fff');
    const part = saved.stars?.length ?? 0;
    ui.btn(40, 474, W - 80, 52, part ? S.resume(part, 12) : S.start, () => {
      if (part) begin(saved.seed!, saved.stars);
      else begin((Math.random() * 2 ** 31) | 0);
      brief();
    }, go);
    if (part) ui.btn(90, 538, W - 180, 38, S.fresh, () => {
      begin((Math.random() * 2 ** 31) | 0);
      brief();
    });
    // Only between tests, since it changes which puzzles are drawn.
    else ui.btn(70, 538, W - 140, 38, `${saved.calm ? '☑' : '☐'} ${S.calm}`, () => {
      saved.calm = !saved.calm;
      save();
    }, { size: 13 });
    ui.para(S.note, W / 2, 600, W - 60, 11, '#c4b5fd');
  };
  const head = (accent: string) => {
    ui.g.fillStyle = 'rgba(0,0,0,0.3)';
    ui.g.fillRect(0, 0, W, 44);
    ui.text(S.step(Math.min(i() + (screen === 'card' ? 0 : 1), steps.length), steps.length), 12, 23, 15, accent, 'left');
    for (let k = 0; k < steps.length; k++) {
      ui.g.fillStyle = k < i() ? COLORS[SKILLS[steps[k]!.skill]!] : 'rgba(255,255,255,0.18)';
      ui.g.fillRect(100 + k * (204 / steps.length), 20, 204 / steps.length - 4, 6);
    }
  };
  const drawBrief = () => {
    const spec = specAt(i());
    const sk = SKILLS[steps[i()]!.skill]!;
    const w = spec.words(ctx.locale());
    const lv = levelOf(steps, stars, i());
    const key = Object.keys(w.tips).map(Number).filter((k) => k <= lv);
    head(ACCENT);
    ui.box(22, 110, W - 44, 400, 20, spec.theme.panel, COLORS[sk], 2);
    ui.text(S.skills[sk], W / 2, 150, 16, COLORS[sk], 'center', undefined, 800);
    ui.text(w.title, W / 2, 190, 28, spec.theme.accent, 'center', W - 70, 900);
    let y = ui.para(w.tips[0]!, W / 2, 240, W - 90, 14.5, spec.theme.ink);
    const top = Math.max(...key);
    if (top > 0) y = ui.para(w.tips[top]!, W / 2, y + 12, W - 90, 14.5, '#fff');
    ui.btn(70, Math.max(440, y), W - 140, 50, S.begin, play, { ...go, fill: spec.theme.accent });
  };
  const drawPlay = () => {
    const spec = specAt(screen === 'card' ? i() - 1 : i());
    const { g } = ui;
    g.fillStyle = spec.theme.bg;
    g.fillRect(0, 0, W, H);
    spec.backdrop?.(g, ctx.settings.reducedMotion ? 0 : time);
    trial!.render(ui);
    if (screen === 'card') ui.cover();
    head(spec.theme.accent);
    if (screen === 'play') {
      if (trial!.restart) ui.btn(10, 590, 160, 42, S.restart, () => trial!.restart!());
      ui.btn(W - 120, 590, 110, 42, S.skip, () => judge({ stars: 0, why: '' }));
      return;
    }
    const v = verdict!;
    ui.box(16, 400, W - 32, 226, 18, PANEL, ACCENT, 2);
    ui.text(S.result[v.stars]!, W / 2, 428, 20, ACCENT, 'center', undefined, 900);
    for (let k = 0; k < 3; k++) ui.text('★', W / 2 + (k - 1) * 40, 462, 28, k < v.stars ? '#facc15' : 'rgba(255,255,255,0.2)');
    if (v.why) ui.para(v.why, W / 2, 494, W - 70, 13, '#fff');
    if (time - cardT > 0.4) ui.btn(60, 570, W - 120, 44, i() < steps.length ? S.next : S.results, next, go);
  };
  const drawResults = () => {
    const p = profile(steps, stars);
    const before = ctx.daily ? undefined : saved.runs[saved.runs.length - 2];
    ui.text(S.yours, W / 2, 46, 26, ACCENT, 'center', undefined, 900);
    wheel(W / 2, 222, 112, p, before);
    const n = overall(p);
    ui.text(S.overall(n), W / 2, 410, 22, '#fff', 'center', undefined, 900);
    if (before) ui.text(S.trend(n - overall(before)), W / 2, 438, 14, '#f5d0fe');
    const w = weakest(p);
    ui.para(S.advice(S.skills[SKILLS[w]!], GAMES[SKILLS[w]!].map((q) => q.words(ctx.locale()).title).join(', ')), W / 2, 468, W - 60, 13, COLORS[SKILLS[w]!]);
    ui.para(S.note, W / 2, 514, W - 60, 11, '#c4b5fd');
    ui.btn(60, 556, W - 120, 50, S.finish, finish, go);
  };
  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.imageSmoothingEnabled = true;
    ui.begin(g, time);
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#221b4d');
    bg.addColorStop(1, BG);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    if (screen === 'menu') drawMenu();
    else if (screen === 'brief') drawBrief();
    else if (screen === 'results') drawResults();
    else drawPlay();
    ui.end();
  };
  const check = () => {
    if (screen !== 'play') return;
    const v = trial?.result();
    if (v) judge(v);
  };
  const loop = createLoop(
    (dt) => {
      time += dt;
      if (screen !== 'play') return;
      trial?.update?.(dt);
      check();
    },
    render,
    1 / 60,
  );
  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const s = readJSON<Saved | null>(KEY, null);
    saved = { runs: [] };
    if (s && Array.isArray(s.runs)) saved = { ...s, runs: s.runs.filter((r) => Array.isArray(r) && r.length === SKILLS.length) };
    if (!Array.isArray(saved.stars) || saved.seed === undefined) delete saved.stars;
    ended = false;
    time = 0;
    trial = null;
    stars = [];
    screen = 'menu';
    ui.focusAt(W / 2, 500);
    if (ctx.daily) begin(0);
    ctx.onScore(0);
    render();
  };
  reset();
  if (import.meta.env.DEV)
    Object.assign(window, {
      __iq: {
        open: (n: number) => {
          begin(n);
          brief();
        },
        win: (n: number) => judge({ stars: n, why: 'Test.' }),
        next,
        play,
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
}
