import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { creature } from './art';
import { REEFS } from './reefs';
import { STRINGS } from './strings';
import {
  ALL, alive, buy, canBuy, canUse, countOf, eatenBy, get, goalMet, goalValue, health, heatNow, income, newProgress, newState, nextDay, PER_SEASON, settledNow, SPECIES, starsFor, TOOL_COST, TOOLS, totalStars, unlocked, applyTool,
  type EventKind, type Progress, type State, type Tool,
} from './logic';

const W = 360;
const H = 640;
const SCENE = { y: 78, h: 196 };
const GRAPH = { x: 10, y: 298, w: 340, h: 82 };
const SAVE = 'reefkeeper:progress';
const FONT = 'system-ui, sans-serif';
const LINES = ['#fb923c', '#84cc16', '#38bdf8', '#f87171'];
const SIGN: Record<EventKind, string> = { heat: '☀', storm: '⛈', bloom: '❀', pest: '✹', nets: '▦' };
const TOOL_SIGN: Record<Tool, string> = { shade: '⛱', wall: '🧱', rake: '🧹', dive: '🤿' };
const TABS = [['coral', 'weed', 'drift'], ['grazer'], ['hunter'], []] as const;

interface Hot extends Btn {
  id: string;
  label: string;
  on: () => void;
  fill?: string;
  picked?: boolean;
  off?: boolean;
  bare?: boolean;
}

export default function createReefkeeper(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let pr: Progress = newProgress();
  let screen: 'map' | 'reef' | 'log' = 'map';
  let at = 0;
  let st: State = newState(REEFS[0]!);
  let running = false;
  let quick = false;
  let clock = 0;
  let tab = 0;
  let pick: string = 'staghorn';
  let logPick = 'staghorn';
  let toast = { text: '', t: 0 };
  let tipT = 0;
  let flash: { kind: EventKind; t: number } | null = null;
  let endT = -1;
  let stars = 0;
  let seasonDone = false;
  let time = 0;
  let ended = false;
  let kb = false;
  let focus = '';
  let pressed: string | null = null;
  let lastStatus = '';
  const snd = () => ctx.settings.sound;

  const say = (s: string, t = 2.6) => (toast = { text: s, t });
  const score = () => totalStars(pr) * 10 + pr.log.length * 5;
  const save = () => writeJSON(SAVE, pr);
  const status = () => {
    ctx.onScore(score());
    const s = S.status(at + 1, totalStars(pr), pr.log.length);
    if (s !== lastStatus) ctx.onStatus?.((lastStatus = s));
  };
  const inTab = () => (tab === 3 ? [] : SPECIES.filter((x) => st.reef.shop.includes(x.id) && (TABS[tab] as readonly string[]).includes(x.kind)));
  const setTab = (n: number) => {
    tab = n;
    pick = n === 3 ? 'rake' : (inTab()[0]?.id ?? '');
  };
  const open = (n: number) => {
    at = n;
    pr.current = n;
    st = newState(REEFS[n]!, n + 1);
    screen = 'reef';
    running = false;
    clock = 0;
    endT = -1;
    toast.t = 0;
    flash = null;
    tipT = S.tips[n] ? 12 : 0;
    setTab(n === 0 ? 1 : 0);
    focus = 'run';
    save();
  };
  const toMap = () => {
    save();
    screen = 'map';
    running = false;
    toast.t = 0;
    endT = -1;
    focus = `reef${pr.current}`;
  };
  const finishSeason = () => {
    if (ended) return;
    ended = true;
    ctx.onShareText?.(S.share(totalStars(pr), pr.log.length));
    pr.current = Math.min(REEFS.length - 1, at + 1);
    toMap();
    loop.stop();
    render();
    ctx.onGameOver(score());
  };
  const finish = () => {
    running = false;
    endT = 0;
    const won = st.done === 'won';
    focus = won ? 'next' : 'again';
    if (!won) {
      beep(snd(), 200, 300, 'triangle', 0.05);
      return;
    }
    stars = starsFor(health(st));
    const first = pr.stars[at] === 0;
    pr.stars[at] = Math.max(pr.stars[at]!, stars);
    const from = Math.floor(at / PER_SEASON) * PER_SEASON;
    seasonDone = first && pr.stars.slice(from, from + PER_SEASON).every((x) => x > 0);
    haptic(ctx.settings.vibration, [20, 40, 20]);
    [523, 659, 784].forEach((f) => beep(snd(), f, 350, 'triangle', 0.04));
    save();
  };
  const day = () => {
    const before = ALL.filter((x) => alive(st, x.id)).length;
    for (const kind of nextDay(st)) {
      flash = { kind, t: 1.6 };
      beep(snd(), kind === 'storm' ? 90 : 240, 260, 'triangle', 0.06);
      haptic(ctx.settings.vibration, 30);
    }
    if (ALL.filter((x) => alive(st, x.id)).length < before) beep(snd(), 220, 90, 'triangle', 0.03);
    for (const id of settledNow(st)) if (!pr.log.includes(id)) {
      pr.log.push(id);
      say(S.logged(S.names[id]!));
      beep(snd(), 880, 160, 'sine', 0.05);
      save();
    }
    if (st.done) finish();
  };
  const act = () => {
    const tool = tab === 3;
    const ok = tool ? applyTool(st, pick as Tool) : buy(st, pick);
    if (ok) {
      beep(snd(), 560, 80, 'triangle', 0.05);
      tipT = Math.min(tipT, 4);
      return;
    }
    const cost = tool ? TOOL_COST[pick as Tool] : get(pick).cost;
    if (st.shells < cost) say(S.poor, 1.6);
    else if (!tool) say(S.full, 1.6);
  };

  const buttons = (): Hot[] => {
    const out: Hot[] = [];
    const add = (id: string, x: number, y: number, w: number, h: number, label: string, on: () => void, more: Partial<Hot> = {}) => out.push({ id, x, y, w, h, label, on, ...more });
    if (screen === 'map') {
      REEFS.forEach((_, n) => add(`reef${n}`, 12 + (n % 4) * 85.5, 62 + Math.floor(n / PER_SEASON) * 156, 79, 110, String(n + 1), () => (unlocked(pr, n) ? open(n) : say(S.locked)), { bare: true }));
      add('log', 12, H - 76, W - 24, 54, S.log(pr.log.length), () => ((screen = 'log'), (focus = 'l0')), { fill: '#b45309' });
      return out;
    }
    if (screen === 'log') {
      SPECIES.forEach((x, i) => add(`l${i}`, 10 + (i % 5) * 69, 46 + Math.floor(i / 5) * 72, 64, 67, '', () => (logPick = x.id), { bare: true }));
      add('map', 110, H - 56, 140, 44, S.map, toMap);
      return out;
    }
    if (endT >= 0) {
      if (st.done === 'won') {
        const end = seasonDone || at === REEFS.length - 1;
        add('next', 60, 400, W - 120, 50, end ? S.finish : S.nextReef, () => (end ? finishSeason() : open(at + 1)), { fill: '#16a34a' });
        add('again', 60, 458, W - 120, 42, S.again, () => open(at));
      } else {
        add('again', 60, 400, W - 120, 50, S.tryAgain, () => open(at), { fill: '#16a34a' });
        add('map', 60, 458, W - 120, 42, S.map, toMap);
      }
      return out;
    }
    S.tabs.forEach((t, i) => add(`tab${i}`, 8 + i * 86.5, 386, 84, 28, t, () => setTab(i), { picked: tab === i }));
    if (tab === 3) TOOLS.forEach((t, i) => add(t, 8 + i * 86.5, 420, 84, 84, '', () => (pick = t), { bare: true, picked: pick === t, off: !canUse(st, t) }));
    else inTab().forEach((x, i) => add(x.id, 8 + (i % 5) * 69.2, 420 + Math.floor(i / 5) * 44, 67, 41, '', () => (pick = x.id), { bare: true, picked: pick === x.id, off: !canBuy(st, x.id) }));
    if (pick) {
      const can = tab === 3 ? canUse(st, pick as Tool) : canBuy(st, pick);
      add('buy', 252, 514, 100, 56, tab === 3 ? S.spend(TOOL_COST[pick as Tool]) : S.buy(get(pick).cost), act, { fill: '#b45309', off: !can });
    }
    add('map', 8, 582, 92, 48, S.map, toMap);
    add('run', 106, 582, 176, 48, running ? S.pause : S.play, () => (running = !running), { fill: '#16a34a' });
    add('speed', 288, 582, 64, 48, quick ? S.fast : S.slow, () => (quick = !quick), { picked: quick });
    return out;
  };

  // ---- drawing -------------------------------------------------------------
  type G = CanvasRenderingContext2D;
  const box = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string, edge?: string, lw = 1.5) => {
    g.fillStyle = fill;
    roundRectPath(g, x, y, w, h, r);
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = lw;
      g.stroke();
    }
  };
  const fit = (g: G, s: string, x: number, y: number, max: number, px: number, col: string, weight = 800, align: CanvasTextAlign = 'center') => {
    g.font = `${weight} ${px}px ${FONT}`;
    const m = g.measureText(s).width;
    text(g, s, x, y, `${weight} ${m > max ? Math.max(8, (px * max) / m) : px}px ${FONT}`, col, align);
  };

  const drawScene = (g: G) => {
    const t = ctx.settings.reducedMotion ? 0 : time;
    const { y: top, h } = SCENE;
    g.save();
    g.beginPath();
    g.rect(0, top, W, h);
    g.clip();
    const sea = g.createLinearGradient(0, top, 0, top + h);
    sea.addColorStop(0, '#38bdf8');
    sea.addColorStop(1, '#075985');
    g.fillStyle = sea;
    g.fillRect(0, top, W, h);
    g.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < 4; i++) {
      const x = 40 + i * 95 + Math.sin(t * 0.3 + i) * 14;
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x + 24, top);
      g.lineTo(x - 30, top + h);
      g.lineTo(x - 80, top + h);
      g.fill();
    }
    const floor = top + h - 26;
    g.fillStyle = '#a58a6a';
    g.beginPath();
    g.moveTo(0, top + h);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, floor + 6 + Math.sin(x * 0.04) * 5);
    g.lineTo(W, top + h);
    g.fill();
    // The sea bed has twenty places, shared out by cover.
    const beds = SPECIES.filter((x) => x.kind === 'coral' || x.kind === 'weed').flatMap((x) => Array.from({ length: Math.min(20, Math.round((st.pop[x.id] ?? 0) / 4.5 + 0.3)) }, () => x));
    beds.slice(0, 24).forEach((x, i) => {
      const slot = (i * 7) % 24;
      const s = x.kind === 'weed' ? 12 : 15;
      creature(g, x.id, 12 + slot * 14.6, floor - s + 9 + (slot % 3) * 6, s, 1, t);
    });
    // Everything that swims or crawls, a few for each kind.
    ALL.forEach((x, k) => {
      if (x.kind === 'coral' || x.kind === 'weed' || !alive(st, x.id)) return;
      const n = Math.min(7, Math.ceil(Math.sqrt(countOf(st, x.id)) * (x.kind === 'drift' ? 0.8 : 1)));
      const crawl = ['snail', 'urchin', 'clam', 'crab', 'lobster', 'triton', 'starfish'].includes(x.id);
      const s = 5.5 + Math.sqrt(x.kind === 'drift' ? 3 : x.size) * 6.5;
      for (let i = 0; i < n; i++) {
        const a = k * 2.39 + i * 1.71;
        const v = crawl ? 0.06 : 0.16 + (k % 5) * 0.03;
        const px = W / 2 + Math.sin(t * v + a) * (W / 2 - 22);
        const py = crawl ? floor + 2 + ((i * 5 + k * 3) % 14) : top + 26 + ((k * 37 + i * 23) % (h - 88)) + Math.sin(t * 0.8 + a) * 6;
        creature(g, x.id, px, py, s, Math.cos(t * v + a) >= 0 ? 1 : -1, t);
      }
    });
    const heat = heatNow(st);
    if (heat > 0) {
      g.fillStyle = `rgba(239,68,68,${0.28 * heat})`;
      g.fillRect(0, top, W, h);
    }
    if (st.shade > 0) {
      g.fillStyle = 'rgba(15,23,42,0.35)';
      g.fillRect(0, top, W, 12);
      text(g, `⛱ ${st.shade}`, 26, top + 24, `800 14px ${FONT}`, '#fff');
    }
    if (st.wall) text(g, '▟▙▟▙▟▙', W - 50, top + 14, `800 15px ${FONT}`, '#e2e8f0');
    if (flash) {
      g.fillStyle = `rgba(15,23,42,${Math.min(0.55, flash.t * 0.5)})`;
      g.fillRect(0, top, W, h);
      text(g, SIGN[flash.kind], W / 2, top + h / 2 - 22, `800 46px ${FONT}`, '#fde047');
      fit(g, S.events[flash.kind], W / 2, top + h / 2 + 24, 300, 22, '#fff');
    }
    g.restore();
  };
  const drawGraph = (g: G) => {
    const { x, y, w, h } = GRAPH;
    const soon = st.reef.events.find((e) => e.day > st.day || (e.len > 1 && e.day + e.len > st.day));
    fit(g, soon ? `${SIGN[soon.kind]} ${S.next(S.events[soon.kind], Math.max(0, soon.day - st.day))}` : S.calm, 12, 286, 200, 12.5, soon && soon.day - st.day < 5 ? '#fca5a5' : '#bae6fd', 700, 'left');
    box(g, x, y, w, h, 6, '#082f49', '#155e75', 1);
    const px = (d: number) => x + (d / st.reef.days) * w;
    for (const e of st.reef.events) {
      g.fillStyle = 'rgba(253,224,71,0.16)';
      g.fillRect(px(e.day) - 1, y, Math.max(3, (e.len / st.reef.days) * w), h);
      text(g, SIGN[e.kind], px(e.day) + 2, y + 9, `700 11px ${FONT}`, '#fde047');
    }
    const top = Math.max(10, ...st.history.map((p) => Math.max(p.grazers, p.hunters))) * 1.1;
    LINES.forEach((c, k) => {
      g.strokeStyle = c;
      g.lineWidth = 2.4;
      g.setLineDash(k === 1 ? [6, 3] : k === 3 ? [2, 4] : []);
      g.beginPath();
      st.history.forEach((p, d) => {
        const v = k === 0 ? p.coral / 100 : k === 1 ? p.weed / 100 : (k === 2 ? p.grazers : p.hunters) / top;
        g.lineTo(px(d), y + h - 3 - v * (h - 16));
      });
      g.stroke();
    });
    g.setLineDash([]);
    // Names beside the box's edge, in the line's colour.
    S.lines.forEach((l, k) => fit(g, l, 222 + (k % 2) * 66, 280 + Math.floor(k / 2) * 11, 62, 10, LINES[k]!, 800, 'left'));
  };
  const drawCard = (g: G, b: Hot) => {
    const tool = TOOLS.includes(b.id as Tool);
    box(g, b.x, b.y, b.w, b.h, 8, b.picked ? '#0e7490' : '#0c4a6e', b.picked ? '#fde047' : 'rgba(255,255,255,0.2)', b.picked ? 2.5 : 1);
    g.globalAlpha = b.off && !b.picked ? 0.5 : 1;
    if (tool) {
      text(g, TOOL_SIGN[b.id as Tool], b.x + b.w / 2, b.y + 28, `800 26px ${FONT}`, '#fff');
      fit(g, S.tools[b.id as Tool], b.x + b.w / 2, b.y + 58, b.w - 8, 12, '#fff', 700);
    } else {
      const x = get(b.id);
      creature(g, b.id, b.x + 21, b.y + 19, x.size >= 2.5 || b.id === 'barracuda' ? 11 : 13);
      const n = countOf(st, b.id);
      text(g, x.kind === 'coral' || x.kind === 'weed' ? `${n}%` : String(n), b.x + 51, b.y + 14, `800 13px ${FONT}`, n ? '#fff' : '#7dd3fc');
      text(g, `${x.cost}`, b.x + 51, b.y + 30, `700 11px ${FONT}`, '#fde68a');
    }
    g.globalAlpha = 1;
  };
  const list = (ids: string[]) => ids.map((i) => S.names[i]!.toLowerCase()).join(', ');
  const drawInfo = (g: G) => {
    if (!pick) return;
    box(g, 8, 514, 238, 56, 8, '#082f49', '#155e75', 1);
    if (tab === 3) {
      fit(g, S.tools[pick as Tool], 16, 530, 222, 14, '#fff', 800, 'left');
      return fit(g, S.toolInfo[pick as Tool], 16, 552, 222, 12.5, '#bae6fd', 600, 'left');
    }
    const x = get(pick);
    const hungry = x.eats.length > 0 && !x.eats.some((id) => alive(st, id));
    const foes = eatenBy(pick).filter((id) => st.reef.shop.includes(id) || alive(st, id));
    fit(g, S.names[pick]!, 16, 525, 222, 14, '#fff', 800, 'left');
    fit(g, hungry ? S.noFood : x.eats.length ? S.eats(list(x.eats)) : S.kinds[x.kind], 16, 543, 222, 12, hungry ? '#fca5a5' : '#bbf7d0', 600, 'left');
    if (foes.length) fit(g, S.eatenBy(list(foes)), 16, 559, 222, 12, '#fecaca', 600, 'left');
  };

  const drawReef = (g: G) => {
    const hp = health(st);
    fit(g, S.day(st.day, st.reef.days), 12, 18, 92, 15, '#fff', 800, 'left');
    fit(g, `${S.health} ${hp}`, 170, 18, 92, 15, hp >= 60 ? '#86efac' : hp >= 35 ? '#fde047' : '#fca5a5');
    fit(g, `🐚 ${st.shells}`, 262, 18, 56, 15, '#fde68a', 800);
    fit(g, `+${income(st)}`, 326, 18, 40, 12, '#fde68a', 600);
    const goals = st.reef.goals;
    const gw = (W - 16 + 4) / goals.length;
    goals.forEach((q, i) => {
      const ok = goalMet(st, q);
      box(g, 8 + i * gw, 36, gw - 4, 34, 8, ok ? '#166534' : '#0c4a6e', ok ? '#4ade80' : '#38bdf8', 1);
      fit(g, `${ok ? '✓ ' : ''}${S.goal(q, q.kind === 'alive' ? S.names[q.id]! : '')}`, 8 + i * gw + (gw - 4) / 2, 47, gw - 12, 12.5, '#fff');
      fit(g, String(goalValue(st, q)), 8 + i * gw + (gw - 4) / 2, 61, gw - 12, 11, '#bae6fd', 700);
    });
    drawScene(g);
    drawGraph(g);
    if (endT < 0) drawInfo(g);
    const tip = S.tips[at];
    if (tip && tipT > 0 && endT < 0) {
      g.globalAlpha = Math.min(1, tipT);
      box(g, 16, SCENE.y + 8, W - 32, 48, 10, 'rgba(8,30,50,0.94)', '#fde047', 1);
      g.font = `700 13px ${FONT}`;
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      wrapText(g, tip, W / 2, SCENE.y + 23, W - 50, 18);
      g.globalAlpha = 1;
    }
  };
  const drawEnd = (g: G) => {
    const won = st.done === 'won';
    g.fillStyle = `rgba(4,20,35,${Math.min(0.66, endT * 1.5)})`;
    g.fillRect(0, 0, W, H);
    box(g, 30, 176, W - 60, 342, 18, '#0c4a6e', '#fde047', 2);
    fit(g, won ? S.won : S.lost, W / 2, 210, W - 90, 22, '#fff');
    if (won) for (let k = 0; k < 3; k++) text(g, k < stars ? '★' : '☆', W / 2 + (k - 1) * 50, 254, `900 40px ${FONT}`, k < stars ? '#fde047' : '#38739a');
    fit(g, `${S.health} ${health(st)}   ${won ? '★★ 60 · ★★★ 75' : ''}`, W / 2, won ? 294 : 254, W - 90, 14, '#bae6fd', 700);
    st.reef.goals.forEach((q, i) => {
      const ok = goalMet(st, q);
      fit(g, `${ok ? '✓' : '✗'} ${S.goal(q, q.kind === 'alive' ? S.names[q.id]! : '')} (${goalValue(st, q)})`, W / 2, 322 + i * 22, W - 90, 15, ok ? '#86efac' : '#fca5a5', 700);
    });
  };
  const drawLog = (g: G) => {
    fit(g, S.log(pr.log.length), W / 2, 24, 300, 18, '#fde68a');
    const x = get(logPick);
    const seen = pr.log.includes(logPick);
    box(g, 10, 484, W - 20, 90, 10, '#082f49', '#155e75', 1);
    fit(g, seen ? S.names[logPick]! : '?', W / 2, 502, 320, 16, '#fff');
    if (!seen) return fit(g, S.unknown, W / 2, 532, 320, 13, '#bae6fd', 600);
    fit(g, x.eats.length ? S.eats(list(x.eats)) : S.kinds[x.kind], W / 2, 528, 320, 13, '#bbf7d0', 600);
    const foes = eatenBy(logPick);
    if (foes.length) fit(g, S.eatenBy(list(foes)), W / 2, 552, 320, 13, '#fecaca', 600);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#075985');
    bg.addColorStop(1, '#082035');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const all = buttons();
    if (screen === 'map') {
      fit(g, `★ ${totalStars(pr)}/${REEFS.length * 3}`, W / 2, 20, 200, 16, '#fde047');
      S.seasons.forEach((s, k) => text(g, `${k + 1} · ${s}`, 14, 48 + k * 156, `800 14px ${FONT}`, '#bae6fd', 'left'));
    } else if (screen === 'log') drawLog(g);
    else {
      drawReef(g);
      if (endT >= 0) drawEnd(g);
    }
    for (const b of all) {
      if (b.id.startsWith('reef') && screen === 'map') {
        const n = Number(b.id.slice(4));
        const can = unlocked(pr, n);
        const s = pr.stars[n]!;
        const here = n === pr.current;
        box(g, b.x, b.y, b.w, b.h, 12, s ? '#0e7490' : can ? '#0284c7' : '#0b3350', here ? '#fde047' : 'rgba(255,255,255,0.2)', here ? 3 : 1);
        text(g, can ? b.label : '🔒', b.x + b.w / 2, b.y + 30, `800 ${can ? 26 : 18}px ${FONT}`, '#fff');
        g.font = `700 12px ${FONT}`;
        g.fillStyle = can ? '#e0f2fe' : '#5d8aa8';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        wrapText(g, S.reefs[n]!, b.x + b.w / 2, b.y + 58, b.w - 8, 14);
        if (s) text(g, '★'.repeat(s) + '☆'.repeat(3 - s), b.x + b.w / 2, b.y + 98, `700 14px ${FONT}`, '#fde047');
      } else if (screen === 'log' && /^l\d/.test(b.id)) {
        const x = SPECIES[Number(b.id.slice(1))]!;
        const seen = pr.log.includes(x.id);
        box(g, b.x, b.y, b.w, b.h, 10, seen ? '#0e7490' : '#0b3350', logPick === x.id ? '#fde047' : 'rgba(255,255,255,0.15)', logPick === x.id ? 2.5 : 1);
        if (seen) creature(g, x.id, b.x + b.w / 2, b.y + 33, 20, 1, 0);
        else text(g, '?', b.x + b.w / 2, b.y + 35, `800 24px ${FONT}`, '#3b6d8f');
      } else if (b.bare) drawCard(g, b);
      else {
        g.globalAlpha = b.off ? 0.55 : 1;
        box(g, b.x, b.y, b.w, b.h, 10, b.picked ? '#0e7490' : (b.fill ?? '#0c4a6e'), b.picked ? '#fde047' : 'rgba(255,255,255,0.25)', b.picked ? 2.5 : 1.2);
        fit(g, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 8, b.id.startsWith('tab') ? 13 : 15, '#fff');
        g.globalAlpha = 1;
      }
      if (kb && b.id === focus) {
        g.strokeStyle = '#fff';
        g.lineWidth = 3;
        roundRectPath(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 11);
        g.stroke();
      }
    }
    if (toast.t > 0) {
      const y = screen === 'reef' ? SCENE.y + SCENE.h - 40 : H - 116;
      box(g, 30, y, W - 60, 32, 10, 'rgba(8,30,50,0.95)', '#fde047');
      fit(g, toast.text, W / 2, y + 17, W - 76, 13.5, '#fff', 700);
    }
  };

  // ---- time ----------------------------------------------------------------
  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    if (flash && (flash.t -= dt) <= 0) flash = null;
    if (endT >= 0) endT += dt;
    if (running && screen === 'reef') {
      tipT = Math.max(0, tipT - dt);
      clock += dt * (quick ? 3 : 1);
      if (clock >= 1) {
        clock -= 1;
        day();
      }
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = readJSON<Progress | null>(SAVE, null);
    const ok = saved && Array.isArray(saved.stars) && saved.stars.length === REEFS.length && Array.isArray(saved.log) && saved.current >= 0 && saved.current < REEFS.length;
    pr = ok ? { ...saved, log: SPECIES.map((x) => x.id).filter((id) => saved.log.includes(id)) } : newProgress();
    screen = 'map';
    at = pr.current;
    focus = `reef${at}`;
    running = false;
    ended = false;
    seasonDone = false;
    endT = -1;
    toast.t = 0;
    lastStatus = '';
    pressed = null;
    status();
    render();
  };
  reset();

  const press = (id: string) => {
    const b = buttons().find((x) => x.id === id);
    if (!b) return;
    beep(snd(), 520, 25, 'triangle', 0.025);
    b.on();
    const now = buttons();
    if (!now.some((x) => x.id === focus)) focus = (now.find((x) => x.id === 'run') ?? now[0]!).id;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          kb = false;
          pressed = buttons().find((x) => hit(x, a.x, a.y))?.id ?? null;
        } else if (a.phase === 'up') {
          const b = pressed && buttons().find((x) => x.id === pressed);
          pressed = null;
          if (b && hit(b, a.x, a.y)) press(b.id);
        }
      } else if (a.type === 'direction') {
        if (!a.pressed) return;
        kb = true;
        const now = buttons();
        focus = now[nextFocus(now, Math.max(0, now.findIndex((b) => b.id === focus)), a.dir)]!.id;
      } else if (a.type === 'primary') {
        kb = true;
        press(focus);
      } else if (a.type === 'key') press(a.key === 'e' ? 'run' : 'speed');
      else if (a.type === 'digit') {
        if (a.value === 0) press('map');
        else if (a.value <= 4) press(`tab${a.value - 1}`);
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
