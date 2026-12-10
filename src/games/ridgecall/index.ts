import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { budget, buildable, COLS, generateMap, groundAt, MAP_COUNT, MAPS_PER_REGION, mapSeed, reach, regionOf, REGIONS, ROWS, sees, starsFor, type MapDef } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'ridgecall:career';
const CELL = 38;
const GX = (W - COLS * CELL) / 2;
const GY = 78;
const GH = ROWS * CELL;
const SKY: Record<string, string> = { meadow: '#14532d', coast: '#0c4a6e', highland: '#3f3f46', forest: '#052e16', peaks: '#1e1b4b' };

type Screen = 'map' | 'play';

export default function createRidgecall(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const stars: number[] = new Array(MAP_COUNT).fill(0);
  let screen: Screen = 'map';
  let level = 0;
  let m: MapDef | null = null;
  let relays: number[] = [];
  let on = new Set<number>();
  let tipped = false;
  let tipCell = -1;
  let solved = false;
  let solvedT = 0;
  let aim = -1; // the cell a finger (or the keyboard cursor) is over
  let holding = false;
  let cursor = Math.floor(COLS / 2) + (ROWS - 3) * COLS;
  let flash = '';
  let flashT = -10;
  let terrain: HTMLCanvasElement | null = null;
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let restored = false;
  const cache = new Map<number, MapDef>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const total = () => stars.reduce((a, b) => a + b, 0);
  const done = () => stars.filter((s) => s > 0).length;
  const unlocked = () => {
    const i = stars.findIndex((s) => s === 0);
    return i < 0 ? MAP_COUNT - 1 : i;
  };
  const save = () => {
    if (!ended) writeJSON(KEY, { stars });
  };
  const mapAt = (k: number) => {
    let d = cache.get(k);
    if (!d) {
      d = generateMap(regionOf(k), createRng(mapSeed(k)));
      cache.set(k, d);
    }
    return d;
  };
  const status = () => {
    ctx.onScore(total() * 100);
    const s = S.status(total(), done());
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const text = (t: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    t.font = font;
    t.fillStyle = col;
    t.textAlign = align;
    t.textBaseline = 'middle';
    t.fillText(s, x, y, max);
  };
  const button = (t: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on_: () => void, off = false) => {
    t.globalAlpha = off ? 0.35 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on: on_, off });
  };
  const px = (i: number) => GX + ((i % COLS) + 0.5) * CELL;
  const py = (i: number) => GY + (Math.floor(i / COLS) + 0.5) * CELL;

  /** Height colours: sand, grass, moor, rock, snow. */
  const shade = (h: number): [number, number, number] => {
    const stops: [number, [number, number, number]][] = [
      [0, [214, 196, 140]],
      [1.2, [96, 165, 82]],
      [2.6, [62, 120, 60]],
      [3.8, [128, 112, 86]],
      [5, [150, 142, 136]],
      [6.2, [240, 240, 245]],
    ];
    for (let k = 1; k < stops.length; k++) {
      const [h1, c1] = stops[k]!;
      const [h0, c0] = stops[k - 1]!;
      if (h <= h1) {
        const f = Math.max(0, (h - h0) / (h1 - h0));
        return [c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f];
      }
    }
    return stops[stops.length - 1]![1];
  };

  /** A shaded relief map with contour lines, drawn once per map. */
  const paintTerrain = (d: MapDef) => {
    const step = 2;
    const lo = Math.min(...d.height);
    const span = Math.max(1, Math.max(...d.height) - lo);
    const cols = Math.ceil((COLS * CELL) / step);
    const rows = Math.ceil(GH / step);
    const c = document.createElement('canvas');
    c.width = cols;
    c.height = rows;
    const g = c.getContext('2d');
    if (!g) return null;
    const img = g.createImageData(cols, rows);
    const bare = { height: d.height, kind: d.kind.map(() => 'land' as const) };
    const hAt = (x: number, y: number) => groundAt(bare, (x * step) / CELL, (y * step) / CELL);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const h = hAt(x, y);
        const cell = Math.min(ROWS - 1, Math.floor((y * step) / CELL)) * COLS + Math.min(COLS - 1, Math.floor((x * step) / CELL));
        // Colour by height within this map, so every map runs from lowland to its own summits.
        let [r, gg, b] = shade(0.6 + ((h - lo) / span) * 5.2);
        // Light from the top left.
        const slope = ((h - hAt(x - 1, y - 1)) / span) * 14;
        const lit = Math.max(0.6, Math.min(1.35, 1 + slope * 0.55));
        r *= lit;
        gg *= lit;
        b *= lit;
        if (Math.floor(h * 2) !== Math.floor(hAt(x + 1, y) * 2) || Math.floor(h * 2) !== Math.floor(hAt(x, y + 1) * 2)) {
          r *= 0.78;
          gg *= 0.78;
          b *= 0.78;
        }
        if (d.kind[cell] === 'water') {
          const deep = 1 - Math.min(1, ((h - lo) / span) * 4);
          r = 40 - deep * 20;
          gg = 120 - deep * 40;
          b = 190 - deep * 30;
        }
        const o = (y * cols + x) * 4;
        img.data[o] = r;
        img.data[o + 1] = gg;
        img.data[o + 2] = b;
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  };

  const drawTree = (t: CanvasRenderingContext2D, x: number, y: number, s: number) => {
    t.fillStyle = '#3f2a14';
    t.fillRect(x - 1, y + s * 0.4, 2, s * 0.35);
    t.fillStyle = '#14532d';
    t.beginPath();
    t.moveTo(x, y - s * 0.6);
    t.lineTo(x + s * 0.45, y + s * 0.45);
    t.lineTo(x - s * 0.45, y + s * 0.45);
    t.fill();
  };
  const drawMast = (t: CanvasRenderingContext2D, x: number, y: number, tall: number, lit: boolean, col: string) => {
    t.strokeStyle = '#1f2937';
    t.lineWidth = 2;
    t.beginPath();
    t.moveTo(x - 6, y + 8);
    t.lineTo(x, y - tall);
    t.lineTo(x + 6, y + 8);
    t.moveTo(x - 4, y + 2);
    t.lineTo(x + 4, y + 2);
    t.moveTo(x - 2, y - tall / 2);
    t.lineTo(x + 2, y - tall / 2);
    t.stroke();
    const blink = rm() ? 1 : 0.6 + 0.4 * Math.sin(time * 5 + x);
    t.fillStyle = lit ? col : '#475569';
    t.globalAlpha = lit ? blink : 1;
    t.beginPath();
    t.arc(x, y - tall, 3.5, 0, Math.PI * 2);
    t.fill();
    t.globalAlpha = 1;
  };
  const drawVillage = (t: CanvasRenderingContext2D, x: number, y: number, lit: boolean) => {
    for (const [dx, dy, s] of [[-7, 3, 9], [6, 5, 8], [0, -5, 10]] as const) {
      t.fillStyle = lit ? '#fef3c7' : '#94a3b8';
      t.fillRect(x + dx - s / 2, y + dy - s / 2, s, s);
      t.fillStyle = lit ? '#b91c1c' : '#475569';
      t.beginPath();
      t.moveTo(x + dx - s / 2 - 2, y + dy - s / 2);
      t.lineTo(x + dx, y + dy - s);
      t.lineTo(x + dx + s / 2 + 2, y + dy - s / 2);
      t.fill();
      t.fillStyle = lit ? '#f59e0b' : '#334155';
      t.fillRect(x + dx - 1.5, y + dy - 1, 3, 3);
    }
    if (lit && !rm()) {
      t.strokeStyle = `rgba(250,204,21,${0.5 + 0.3 * Math.sin(time * 4)})`;
      t.lineWidth = 1.5;
      for (let k = 0; k < 2; k++) {
        t.beginPath();
        t.arc(x, y - 12, 6 + k * 5 + ((time * 6) % 5), -2.4, -0.7);
        t.stroke();
      }
    }
  };
  /** Links between everything on air, with pulses running out from the station. */
  const drawLinks = (t: CanvasRenderingContext2D, d: MapDef) => {
    const nodes = [d.station, ...relays];
    for (let a = 0; a < nodes.length; a++) {
      const ia = nodes[a]!;
      if (!on.has(ia)) continue;
      const targets = [...nodes.slice(a + 1), ...d.villages];
      for (const ib of targets) {
        if (!on.has(ib) || !sees(d, ia, ib)) continue;
        t.strokeStyle = 'rgba(253,224,71,0.25)';
        t.lineWidth = 5;
        t.beginPath();
        t.moveTo(px(ia), py(ia) - 12);
        t.lineTo(px(ib), py(ib) - 10);
        t.stroke();
        t.strokeStyle = '#fde047';
        t.lineWidth = 1.5;
        t.stroke();
        if (!rm()) {
          const f = (time * 0.8 + ia * 0.13) % 1;
          t.fillStyle = '#fff';
          t.beginPath();
          t.arc(px(ia) + (px(ib) - px(ia)) * f, py(ia) - 12 + (py(ib) - py(ia) + 2) * f, 2, 0, Math.PI * 2);
          t.fill();
        }
      }
    }
  };
  /** What a mast at the aimed cell would see: green lines to links, red dashes where a hill is in the way. */
  const drawAim = (t: CanvasRenderingContext2D, d: MapDef) => {
    if (aim < 0) return;
    const can = buildable(d, aim) && !relays.includes(aim);
    t.strokeStyle = can ? 'rgba(255,255,255,0.35)' : 'rgba(248,113,113,0.5)';
    t.lineWidth = 1;
    t.setLineDash([2, 4]);
    t.beginPath();
    t.arc(px(aim), py(aim), d.range * CELL, 0, Math.PI * 2);
    t.stroke();
    t.setLineDash([]);
    if (can) {
      const probe = { ...d };
      for (const b of [d.station, ...relays, ...d.villages]) {
        const dd = Math.hypot(px(aim) - px(b), py(aim) - py(b)) / CELL;
        if (dd > d.range) continue;
        const ok = sees(probe, aim, b);
        t.strokeStyle = ok ? (on.has(b) ? '#4ade80' : '#a7f3d0') : '#f87171';
        t.lineWidth = ok ? 2 : 1.5;
        t.setLineDash(ok ? [] : [4, 4]);
        t.beginPath();
        t.moveTo(px(aim), py(aim) - 12);
        t.lineTo(px(b), py(b) - 10);
        t.stroke();
      }
      t.setLineDash([]);
      t.globalAlpha = 0.7;
      drawMast(t, px(aim), py(aim), 18, false, '#fff');
      t.globalAlpha = 1;
    }
    t.strokeStyle = kb ? '#fff' : 'rgba(255,255,255,0.8)';
    t.lineWidth = 2;
    t.strokeRect(GX + (aim % COLS) * CELL + 1, GY + Math.floor(aim / COLS) * CELL + 1, CELL - 2, CELL - 2);
  };

  const renderPlay = (t: CanvasRenderingContext2D) => {
    const d = m!;
    const region = regionOf(level);
    t.fillStyle = SKY[region.name]!;
    t.fillRect(0, 0, W, H);
    if (terrain) {
      t.imageSmoothingEnabled = true;
      t.drawImage(terrain, GX, GY, COLS * CELL, GH);
    }
    t.strokeStyle = 'rgba(0,0,0,0.5)';
    t.lineWidth = 3;
    t.strokeRect(GX - 1, GY - 1, COLS * CELL + 2, GH + 2);
    // Trees and waves.
    d.kind.forEach((k, i) => {
      if (k === 'forest') {
        drawTree(t, px(i) - 8, py(i) - 2, 12);
        drawTree(t, px(i) + 7, py(i) + 4, 11);
        drawTree(t, px(i), py(i) - 10, 10);
      } else if (k === 'water' && !rm()) {
        t.strokeStyle = 'rgba(255,255,255,0.25)';
        t.lineWidth = 1;
        const o = Math.sin(time * 1.5 + i) * 3;
        t.beginPath();
        t.moveTo(px(i) - 8 + o, py(i));
        t.quadraticCurveTo(px(i) - 4 + o, py(i) - 3, px(i) + o, py(i));
        t.stroke();
      }
    });
    if (tipCell >= 0 && !solved) {
      t.strokeStyle = '#fde047';
      t.lineWidth = 2;
      t.setLineDash([4, 3]);
      t.beginPath();
      t.arc(px(tipCell), py(tipCell), 14 + (rm() ? 0 : Math.sin(time * 5) * 2), 0, Math.PI * 2);
      t.stroke();
      t.setLineDash([]);
    }
    drawLinks(t, d);
    d.villages.forEach((v) => drawVillage(t, px(v), py(v), on.has(v)));
    drawMast(t, px(d.station), py(d.station), 24, true, '#ef4444');
    for (const r of relays) drawMast(t, px(r), py(r), 18, on.has(r), '#fde047');
    if (!solved) drawAim(t, d);
    // Top bar.
    const lit = d.villages.filter((v) => on.has(v)).length;
    text(t, S.mapName(S.regions[region.name]!, (level % MAPS_PER_REGION) + 1), 12, 20, '900 17px Georgia, serif', '#fef3c7');
    text(t, S.linked(lit, d.villages.length), 12, 44, '800 12px system-ui, sans-serif', lit === d.villages.length ? '#86efac' : '#fcd34d');
    text(t, `${S.relays(relays.length, budget(d))} · ${S.par(d.par)}`, 12, 62, '700 11px system-ui, sans-serif', '#e2e8f0');
    for (let k = 0; k < 3; k++) text(t, '★', W - 110 + k * 16, 52, '900 14px system-ui, sans-serif', k < stars[level]! ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    button(t, W - 50, 8, 40, 32, S.menu, 'rgba(0,0,0,0.35)', toMaps);
    const below = GY + GH + 10;
    if (time - flashT < 1.8) text(t, flash, W / 2, below + 8, '800 12px system-ui, sans-serif', '#fca5a5', 'center', W - 20);
    else if (level < 2 && relays.length === 0) text(t, S.hint, W / 2, below + 8, '700 10px system-ui, sans-serif', '#fef3c7', 'center', W - 16);
    const bw = (W - 32) / 3;
    const by = H - 60;
    button(t, 8, by, bw, 46, S.undo, '#334155', undo, !relays.length || solved);
    button(t, 16 + bw, by, bw, 46, S.clear, '#475569', clear, !relays.length || solved);
    button(t, 24 + bw * 2, by, bw, 46, S.tip, '#a16207', tip, solved);
    if (solved) renderSolved(t);
  };

  const renderSolved = (t: CanvasRenderingContext2D) => {
    if (time - solvedT < 1.1 && !rm()) return;
    hits = [];
    t.fillStyle = 'rgba(2,6,23,0.84)';
    roundRectPath(t, 20, 170, W - 40, 300, 18);
    t.fill();
    text(t, S.solved, W / 2, 214, '900 20px Georgia, serif', '#fde68a', 'center', W - 60);
    const st = Math.max(1, starsFor(relays.length, m!.par) - (tipped ? 1 : 0));
    for (let k = 0; k < 3; k++) text(t, '★', W / 2 + (k - 1) * 44, 262, '900 36px system-ui, sans-serif', k < st ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    text(t, S.used(relays.length, m!.par), W / 2, 302, '800 13px system-ui, sans-serif', '#e2e8f0', 'center');
    if (tipped) text(t, S.usedTip, W / 2, 324, '700 11px system-ui, sans-serif', '#cbd5e1', 'center');
    if (level + 1 < MAP_COUNT) button(t, 60, 346, W - 120, 46, S.next, '#16a34a', () => open(level + 1));
    button(t, 60, 402, W - 120, 40, S.maps, '#475569', toMaps);
  };

  const renderMap = (t: CanvasRenderingContext2D) => {
    const g = t.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(1, '#14532d');
    t.fillStyle = g;
    t.fillRect(0, 0, W, H);
    // Hills with a mast on the ridge, sending rings.
    t.fillStyle = '#166534';
    t.beginPath();
    t.moveTo(0, 130);
    t.quadraticCurveTo(90, 60, 180, 110);
    t.quadraticCurveTo(270, 150, W, 90);
    t.lineTo(W, 150);
    t.lineTo(0, 150);
    t.fill();
    drawMast(t, 292, 104, 26, true, '#ef4444');
    if (!rm()) {
      t.strokeStyle = 'rgba(253,224,71,0.6)';
      t.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const r = 10 + ((time * 18 + k * 14) % 42);
        t.globalAlpha = 1 - r / 52;
        t.beginPath();
        t.arc(292, 78, r, -2.6, -0.5);
        t.stroke();
      }
      t.globalAlpha = 1;
    }
    text(t, S.title, W / 2 - 30, 40, '900 28px Georgia, serif', '#fef3c7', 'center');
    text(t, S.subtitle, W / 2, 168, '700 12px system-ui, sans-serif', '#bbf7d0', 'center');
    text(t, `★ ${total()} / ${MAP_COUNT * 3}`, W / 2, 188, '800 13px system-ui, sans-serif', '#facc15', 'center');
    const open_ = unlocked();
    REGIONS.forEach((r, ri) => {
      const y = 206 + ri * 74;
      text(t, S.regions[r.name]!, 14, y + 8, '800 12px system-ui, sans-serif', '#e2e8f0');
      for (let j = 0; j < MAPS_PER_REGION; j++) {
        const i = ri * MAPS_PER_REGION + j;
        const x = 12 + j * 57;
        const can = i <= open_;
        t.fillStyle = can ? SKY[r.name]! : 'rgba(255,255,255,0.06)';
        roundRectPath(t, x, y + 18, 51, 48, 8);
        t.fill();
        if (kb && hits.length === focus) {
          t.strokeStyle = '#facc15';
          t.lineWidth = 3;
          t.stroke();
        }
        if (can) {
          text(t, String(j + 1), x + 25.5, y + 36, '900 16px system-ui, sans-serif', '#fff', 'center');
          for (let k = 0; k < 3; k++) text(t, '★', x + 13 + k * 12.5, y + 56, '900 10px system-ui, sans-serif', k < stars[i]! ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
        } else text(t, '🔒', x + 25.5, y + 42, '14px system-ui, sans-serif', '#78716c', 'center');
        hits.push({ x, y: y + 18, w: 51, h: 48, off: !can, on: () => open(i) });
      }
    });
    if (total() > 0) button(t, 120, H - 46, W - 240, 34, S.finish, '#475569', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'map' || !m) renderMap(t);
    else renderPlay(t);
  };

  const refresh = () => {
    if (!m) return;
    on = reach(m, relays);
    if (!solved && m.villages.every((v) => on.has(v))) {
      solved = true;
      solvedT = time;
      aim = -1;
      const st = Math.max(1, starsFor(relays.length, m.par) - (tipped ? 1 : 0));
      stars[level] = Math.max(stars[level]!, st);
      save();
      focus = 0;
      haptic(ctx.settings.vibration, [20, 40, 20]);
      for (let k = 0; k < 5; k++) beep(snd(), 440 * 2 ** (k / 4), 160, 'sine', 0.05);
    }
  };
  const open = (i: number) => {
    level = i;
    m = mapAt(i);
    terrain = paintTerrain(m);
    relays = [];
    tipped = false;
    tipCell = -1;
    solved = false;
    aim = kb ? cursor : -1;
    screen = 'play';
    focus = -1;
    refresh();
  };
  const toMaps = () => {
    screen = 'map';
    aim = -1;
    focus = Math.max(0, unlocked());
  };
  const say = (s: string) => {
    flash = s;
    flashT = time;
    beep(snd(), 180, 90, 'square', 0.03);
  };
  /** Build a mast on a cell, or take one down. */
  const toggle = (i: number) => {
    if (!m || solved || i < 0) return;
    const at = relays.indexOf(i);
    if (at >= 0) {
      relays.splice(at, 1);
      beep(snd(), 300, 50, 'triangle', 0.03);
    } else if (!buildable(m, i)) {
      beep(snd(), 150, 60, 'square', 0.02);
      return;
    } else if (relays.length >= budget(m)) {
      say(S.full);
      return;
    } else {
      relays.push(i);
      if (i === tipCell) tipCell = -1;
      haptic(ctx.settings.vibration, 12);
      beep(snd(), 520 + relays.length * 40, 60, 'triangle', 0.04);
    }
    refresh();
  };
  const undo = () => {
    if (!relays.length || solved) return;
    relays.pop();
    refresh();
  };
  const clear = () => {
    if (solved) return;
    relays = [];
    refresh();
  };
  /** Point at a mast from the stored plan that isn't up yet (costs a star). */
  const tip = () => {
    if (!m || solved) return;
    const next = m.plan.find((p) => !relays.includes(p));
    if (next === undefined) return;
    tipped = true;
    tipCell = next;
  };
  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - GX) / CELL);
    const r = Math.floor((y - GY) / CELL);
    return c >= 0 && c < COLS && r >= 0 && r < ROWS ? r * COLS + c : -1;
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, { stars });
    ctx.onShareText?.(S.share(total(), done()));
    loop.stop();
    render();
    ctx.onGameOver(total() * 100);
  };

  const update = (dt: number) => {
    time += dt;
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < MAP_COUNT && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    restored = true;
    screen = 'map';
    m = null;
    ended = false;
    lastStatus = '';
    focus = unlocked();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __ridgecall: () => ({ stars, relays, get m() { return m; }, open, toggle, refresh }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      holding = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const playing = screen === 'play' && !solved;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          const cell = playing ? cellAt(a.x, a.y) : -1;
          if (cell >= 0) {
            holding = true;
            aim = cell;
            return;
          }
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.phase === 'move' && holding) {
          aim = cellAt(a.x, a.y);
        } else if (a.phase === 'up' && holding) {
          holding = false;
          const cell = cellAt(a.x, a.y);
          aim = -1;
          if (cell >= 0) toggle(cell);
        }
        return;
      }
      kb = true;
      if (playing) {
        if (a.type === 'direction' && a.pressed) {
          const c = (cursor % COLS) + (a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : 0);
          const r = Math.floor(cursor / COLS) + (a.dir === 'up' ? -1 : a.dir === 'down' ? 1 : 0);
          cursor = Math.max(0, Math.min(ROWS - 1, r)) * COLS + Math.max(0, Math.min(COLS - 1, c));
          aim = cursor;
        } else if (a.type === 'primary') {
          aim = cursor;
          toggle(cursor);
          if (!solved) aim = cursor;
        } else if (a.type === 'digit') {
          if (a.value === 0) undo();
          else if (a.value === 1) tip();
          else if (a.value === 2) clear();
        } else if (a.type === 'key' && a.key === 'q') toMaps();
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
