import type { Game, GameContext, InputAction } from './contract';
import { createLoop } from './loop';
import { prepareContext, roundRectPath } from './canvas';
import { beep, haptic } from './sound';
import { pickStrings } from './i18n';
import { hit, nextFocus, text, wrapText, type Btn } from './ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';

/**
 * A shell for turn-based strategy games with a set of levels: level map,
 * stars, saving, a rules page, win and lose panels, messages, and keyboard
 * focus. A game supplies its rules, its buttons and its drawing. Everything
 * that can be pressed is a `Hot`, board squares included, so touch, mouse and
 * arrow keys all work the same way.
 */

export const W = 360;
export const H = 640;
/** Games draw below this line; the menu and help buttons sit above it. */
export const TOP = 44;
export const FONT = 'system-ui, sans-serif';
export type G = CanvasRenderingContext2D;

export interface Hot extends Btn {
  id: string;
  on: () => void;
  label?: string;
  fill?: string;
  /** Chosen: outlined in yellow. */
  picked?: boolean;
  /** Dimmed, but still pressable so the game can say why not. */
  off?: boolean;
  /** Draw it yourself (a board square). Nothing is drawn if this does nothing. */
  draw?: (g: G, b: Btn) => void;
}

export interface Result {
  won: boolean;
  /** 1–3 when won. */
  stars: number;
  /** One line about how it went. */
  note?: string;
}

export interface Api {
  level: number;
  /** Seconds since the game opened, for animation; stands still with reduced motion. */
  time: number;
  say(message: string, seconds?: number): void;
  play(sound: 'move' | 'good' | 'bad' | 'hit'): void;
}

export interface Spec<S> {
  id: string;
  title: string;
  /** Background gradient and button colour. */
  colors: [top: string, bottom: string, button: string];
  /** One per level, in groups of four. */
  names: string[];
  /** How to play, one short paragraph each. */
  rules: string[];
  create(level: number, attempt: number): S;
  /** Text at the top, between the buttons. */
  head(s: S, api: Api): string;
  hots(s: S, api: Api): Hot[];
  draw(g: G, s: S, api: Api): void;
  /** Drawn above the buttons. */
  over?(g: G, s: S, api: Api): void;
  /** Computer turns and animation. */
  tick?(s: S, dt: number, api: Api): void;
  result(s: S): Result | null;
}

interface Save {
  stars: number[];
  at: number;
  seen: boolean;
}

const STRINGS = {
  en: {
    how: 'How to play', ok: 'Got it', next: '▶ Next level', finish: '▶ Finish chapter', again: '⟲ Play again', retry: '⟲ Try again', map: '☰ Levels', won: 'Victory!', lost: 'Not this time', locked: 'Win the level before to unlock',
    status: (n: number, s: number) => `Level ${n} · ★${s}`, share: (t: string, s: number, all: number) => `PocketArcade ${t} · ★${s}/${all}`,
  },
  es: {
    how: 'Cómo se juega', ok: 'Entendido', next: '▶ Siguiente nivel', finish: '▶ Terminar capítulo', again: '⟲ Jugar otra vez', retry: '⟲ Intentar de nuevo', map: '☰ Niveles', won: '¡Victoria!', lost: 'Esta vez no', locked: 'Gana el nivel anterior para desbloquearlo',
    status: (n: number, s: number) => `Nivel ${n} · ★${s}`, share: (t: string, s: number, all: number) => `PocketArcade ${t} · ★${s}/${all}`,
  },
  zh: {
    how: '玩法', ok: '明白了', next: '▶ 下一关', finish: '▶ 完成本章', again: '⟲ 再玩一次', retry: '⟲ 再试一次', map: '☰ 关卡', won: '胜利！', lost: '这次没成功', locked: '先赢下上一关才能解锁',
    status: (n: number, s: number) => `第 ${n} 关 · ★${s}`, share: (t: string, s: number, all: number) => `PocketArcade ${t} · ★${s}/${all}`,
  },
};

export function box(g: G, x: number, y: number, w: number, h: number, r: number, fill: string, edge?: string, lw = 1.5): void {
  g.fillStyle = fill;
  roundRectPath(g, x, y, w, h, r);
  g.fill();
  if (!edge) return;
  g.strokeStyle = edge;
  g.lineWidth = lw;
  g.stroke();
}

/** One line of text, shrunk to fit `max` pixels. */
export function fit(g: G, s: string, x: number, y: number, max: number, px: number, color = '#fff', align: CanvasTextAlign = 'center', weight = 700): void {
  g.font = `${weight} ${px}px ${FONT}`;
  const m = g.measureText(s).width;
  text(g, s, x, y, `${weight} ${m > max ? Math.max(8, (px * max) / m) : px}px ${FONT}`, color, align);
}

/** Wrapped text; returns the y below it. */
export function para(g: G, s: string, x: number, y: number, max: number, px: number, color = '#fff', align: CanvasTextAlign = 'left'): number {
  g.font = `600 ${px}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  return wrapText(g, s, x, y, max, Math.round(px * 1.35));
}

export function disc(g: G, x: number, y: number, r: number, fill: string, edge?: string, lw = 1.5): void {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = fill;
  g.fill();
  if (!edge) return;
  g.strokeStyle = edge;
  g.lineWidth = lw;
  g.stroke();
}

export function stroke(g: G, color: string, lw: number, ...p: number[]): void {
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
  g.stroke();
}

/** A hexagon with flat sides left and right, for pointy-top grids. */
export function hexPath(g: G, x: number, y: number, r: number): void {
  g.beginPath();
  for (let k = 0; k < 6; k++) g.lineTo(x + r * Math.sin((k * Math.PI) / 3), y - r * Math.cos((k * Math.PI) / 3));
  g.closePath();
}

const TUNES = { move: [[440, 60]], good: [[523, 90], [784, 160]], bad: [[220, 200]], hit: [[140, 140]] } as const;

export function createCampaign<S>(ctx: GameContext, make: (locale: string) => Spec<S>): Game {
  let spec = make(ctx.locale());
  let T = pickStrings(STRINGS, ctx.locale());
  const key = `${spec.id}:progress`;
  const count = spec.names.length;
  let save: Save = { stars: Array<number>(count).fill(0), at: 0, seen: false };
  let screen: 'map' | 'play' | 'rules' = 'map';
  let back: 'map' | 'play' = 'map';
  let s: S | null = null;
  let attempt = 0;
  let result: Result | null = null;
  let endT = 0;
  let chapterDone = false;
  let toast = { text: '', t: 0 };
  let focus = '';
  let kb = false;
  let pressed: string | null = null;
  let ended = false;
  let last = '';

  const tune = (k: keyof typeof TUNES) => TUNES[k].forEach(([f, ms]) => beep(ctx.settings.sound, f, ms, 'triangle', 0.045));
  const api: Api = {
    level: 0,
    time: 0,
    say: (t, sec = 2.4) => (toast = { text: t, t: sec }),
    play: (k) => {
      tune(k);
      if (k === 'hit') haptic(ctx.settings.vibration, 20);
    },
  };
  const total = () => save.stars.reduce((a, b) => a + b, 0);
  const store = () => writeJSON(key, save);
  const open = (n: number) => {
    api.level = n;
    save.at = n;
    s = spec.create(n, attempt++);
    result = null;
    endT = 0;
    toast.t = 0;
    screen = 'play';
    focus = '';
    if (!save.seen) {
      back = 'play';
      screen = 'rules';
      save.seen = true;
      focus = 'ok';
    }
    store();
  };
  const toMap = () => {
    screen = 'map';
    result = null;
    toast.t = 0;
    focus = `L${save.at}`;
    store();
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    save.at = Math.min(count - 1, api.level + 1);
    ctx.onShareText?.(T.share(spec.title, total(), count * 3));
    toMap();
    loop.stop();
    render();
    ctx.onGameOver(total() * 10);
  };
  const settle = (r: Result) => {
    result = r;
    endT = 0;
    toast.t = 0;
    focus = r.won ? 'next' : 'again';
    tune(r.won ? 'good' : 'bad');
    if (!r.won) return;
    haptic(ctx.settings.vibration, [20, 40, 20]);
    const n = api.level;
    const first = !save.stars[n];
    save.stars[n] = Math.max(save.stars[n]!, r.stars);
    const from = n - (n % 4);
    chapterDone = (first && save.stars.slice(from, from + 4).every((x) => x > 0)) || n === count - 1;
    store();
  };

  const hots = (): Hot[] => {
    if (screen === 'rules') return [{ id: 'ok', x: 90, y: 580, w: 180, h: 46, label: T.ok, on: () => ((screen = back), (focus = '')) }];
    if (screen === 'map') {
      const out: Hot[] = spec.names.map((_, n) => ({
        id: `L${n}`, x: 12 + (n % 4) * 85.5, y: 60 + Math.floor(n / 4) * 160, w: 79, h: 128, draw: (g, b) => drawLevel(g, b, n),
        on: () => (n === 0 || save.stars[n - 1] || save.stars[n] ? open(n) : api.say(T.locked)),
      }));
      out.push({ id: 'how', x: 60, y: 570, w: 240, h: 48, label: `? ${T.how}`, on: () => ((back = 'map'), (screen = 'rules'), (focus = 'ok')) });
      return out;
    }
    if (result) {
      const y = 396;
      const out: Hot[] = result.won
        ? [{ id: 'next', x: 60, y, w: 240, h: 50, label: chapterDone ? T.finish : T.next, fill: '#15803d', on: () => (chapterDone ? finish() : open(api.level + 1)) }]
        : [];
      out.push({ id: 'again', x: 60, y: y + out.length * 56, w: 240, h: 46, label: result.won ? T.again : T.retry, fill: result.won ? undefined : '#15803d', on: () => open(api.level) });
      out.push({ id: 'menu', x: 60, y: y + out.length * 56, w: 240, h: 44, label: T.map, on: toMap });
      return out;
    }
    return [
      ...spec.hots(s!, api),
      { id: 'menu', x: 6, y: 5, w: 44, h: 34, label: '☰', on: toMap },
      { id: 'help', x: W - 50, y: 5, w: 44, h: 34, label: '?', on: () => ((back = 'play'), (screen = 'rules'), (focus = 'ok')) },
    ];
  };

  const drawLevel = (g: G, b: Btn, n: number) => {
    const st = save.stars[n]!;
    const can = n === 0 || !!st || !!save.stars[n - 1];
    box(g, b.x, b.y, b.w, b.h, 12, can ? spec.colors[2] : 'rgba(0,0,0,0.3)', n === save.at ? '#fde047' : 'rgba(255,255,255,0.2)', n === save.at ? 3 : 1);
    text(g, can ? String(n + 1) : '🔒', b.x + b.w / 2, b.y + 32, `800 ${can ? 26 : 18}px ${FONT}`);
    para(g, spec.names[n]!, b.x + b.w / 2, b.y + 64, b.w - 8, 12.5, can ? '#fff' : 'rgba(255,255,255,0.55)', 'center');
    if (st) text(g, '★'.repeat(st) + '☆'.repeat(3 - st), b.x + b.w / 2, b.y + 114, `700 14px ${FONT}`, '#fde047');
  };
  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, spec.colors[0]);
    bg.addColorStop(1, spec.colors[1]);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    if (screen === 'map') fit(g, `★ ${total()}/${count * 3}`, W / 2, 28, 200, 18, '#fde047', 'center', 800);
    else if (screen === 'rules') {
      fit(g, T.how, W / 2, 34, 300, 22, '#fde047', 'center', 800);
      let y = 78;
      for (const r of spec.rules) {
        disc(g, 24, y, 4, '#fde047');
        y = para(g, r, 38, y, W - 58, 14.5) + 10;
      }
    } else {
      fit(g, spec.head(s!, api), W / 2, 22, W - 112, 15);
      spec.draw(g, s!, api);
    }
    const paint = (b: Hot) => {
      if (b.draw) b.draw(g, b);
      else {
        g.globalAlpha = b.off ? 0.5 : 1;
        box(g, b.x, b.y, b.w, b.h, 10, b.fill ?? spec.colors[2], b.picked ? '#fde047' : 'rgba(255,255,255,0.3)', b.picked ? 3 : 1.2);
        fit(g, b.label ?? '', b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 8, Math.min(16, b.h * 0.45));
        g.globalAlpha = 1;
      }
    };
    const all = hots();
    if (result && screen === 'play') {
      spec.hots(s!, api).forEach(paint);
      spec.over?.(g, s!, api);
      g.fillStyle = `rgba(5,10,25,${Math.min(0.72, endT * 1.4)})`;
      g.fillRect(0, 0, W, H);
      box(g, 30, 196, W - 60, 374, 18, spec.colors[1], '#fde047', 2);
      fit(g, result.won ? T.won : T.lost, W / 2, 234, 270, 25, '#fff', 'center', 800);
      if (result.won) for (let k = 0; k < 3; k++) text(g, k < result.stars ? '★' : '☆', W / 2 + (k - 1) * 50, 286, `900 42px ${FONT}`, k < result.stars ? '#fde047' : 'rgba(255,255,255,0.4)');
      if (result.note) para(g, result.note, W / 2, result.won ? 336 : 300, 260, 15, '#e2e8f0', 'center');
    }
    all.forEach(paint);
    if (screen === 'play' && !result) spec.over?.(g, s!, api);
    const f = kb && all.find((b) => b.id === focus);
    if (f) {
      for (const [c, lw] of [['#000', 5], ['#fff', 2.5]] as const) {
        g.strokeStyle = c;
        g.lineWidth = lw;
        roundRectPath(g, f.x - 1, f.y - 1, f.w + 2, f.h + 2, 8);
        g.stroke();
      }
    }
    if (toast.t > 0) {
      const y = screen === 'play' ? TOP + 4 : 532;
      box(g, 24, y, W - 48, 32, 10, 'rgba(5,10,25,0.95)', '#fde047');
      fit(g, toast.text, W / 2, y + 17, W - 64, 14);
    }
  };
  const update = (dt: number) => {
    if (!ctx.settings.reducedMotion) api.time += dt;
    toast.t = Math.max(0, toast.t - dt);
    if (result) endT += dt;
    if (screen === 'play' && !result) {
      spec.tick?.(s!, dt, api);
      const r = spec.result(s!);
      if (r) settle(r);
    }
    const now = T.status((screen === 'map' ? save.at : api.level) + 1, total());
    if (now !== last) ctx.onStatus?.((last = now));
    ctx.onScore(total() * 10);
  };
  const loop = createLoop(update, render, 1 / 60);

  const press = (id: string) => {
    const b = hots().find((x) => x.id === id);
    if (!b) return;
    if (id.length > 2 || screen !== 'play') beep(ctx.settings.sound, 520, 25, 'triangle', 0.025);
    b.on();
  };
  const reset = () => {
    loop.stop();
    spec = make(ctx.locale());
    T = pickStrings(STRINGS, ctx.locale());
    const v = readJSON<Save | null>(key, null);
    const ok = v && Array.isArray(v.stars) && v.stars.length === count && v.stars.every((x) => x >= 0 && x <= 3) && v.at >= 0 && v.at < count;
    save = ok ? { stars: [...v.stars], at: v.at, seen: !!v.seen } : { stars: Array<number>(count).fill(0), at: 0, seen: false };
    screen = 'map';
    result = null;
    ended = false;
    chapterDone = false;
    pressed = null;
    toast.t = 0;
    last = '';
    focus = `L${save.at}`;
    ctx.onScore(total() * 10);
    render();
  };
  reset();

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        // Later buttons are drawn on top, so they are hit first.
        const under = () => hots().reverse().find((b) => hit(b, a.x, a.y))?.id ?? null;
        if (a.phase === 'down') {
          kb = false;
          pressed = under();
        } else if (a.phase === 'up') {
          const id = pressed;
          pressed = null;
          if (id && under() === id) {
            focus = id;
            press(id);
          }
        }
      } else if (a.type === 'direction') {
        if (!a.pressed) return;
        kb = true;
        const all = hots();
        const i = all.findIndex((b) => b.id === focus);
        focus = (i < 0 ? all[0]! : all[nextFocus(all, i, a.dir)]!).id;
      } else if (a.type === 'primary') {
        kb = true;
        const all = hots();
        if (all.some((b) => b.id === focus)) press(focus);
        else focus = all[0]!.id;
      } else if (a.type === 'key') {
        // Q and E step through the buttons below the board, which have labels.
        kb = true;
        const all = hots().filter((b) => !b.draw);
        const i = all.findIndex((b) => b.id === focus);
        focus = all[(i + (a.key === 'e' ? 1 : all.length - (i < 0 ? 0 : 1))) % all.length]!.id;
      } else if (a.type === 'digit' && a.value === 0 && screen === 'play') toMap();
    },
    dispose: () => {
      loop.stop();
      store();
    },
  };
}
