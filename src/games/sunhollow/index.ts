import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, hexPath, W, type G, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { act, CELLS, create, endTurn, FELL, option, RAYS, shaded, starsFor, sunAt, think, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  at: number;
  wait: number;
  peek: boolean;
}
const R = 27;
const CX = W / 2;
const CY = 268;
const px = (c: number) => CX + (CELLS[c]!.q + CELLS[c]!.r / 2) * R * 1.732;
const py = (c: number) => CY + CELLS[c]!.r * R * 1.5;
const SOIL = ['#3f5b2c', '#4d7233', '#5f8c3a', '#77a843'];

function tree(g: G, x: number, y: number, who: number, size: number, dim: boolean): void {
  g.globalAlpha = dim ? 0.5 : 1;
  const h = [5, 9, 13, 18][size]!;
  if (who === 2) box(g, x - 8, y + 10 - h * 1.3, 16, h * 1.3, 5, '#a8a29e', '#44403c', 2);
  else if (!size) disc(g, x, y + 3, 5, who ? '#fb923c' : '#e0f2fe', '#111827', 1.5);
  else {
    box(g, x - 2, y + 2, 4, 12, 1, '#78350f');
    if (who === 0) disc(g, x, y + 4 - h * 0.6, h * 0.78, '#38bdf8', '#0c4a6e', 2);
    else {
      g.beginPath();
      g.moveTo(x, y + 4 - h * 1.5);
      g.lineTo(x + h * 0.8, y + 6);
      g.lineTo(x - h * 0.8, y + 6);
      g.closePath();
      g.fillStyle = '#fb923c';
      g.fill();
      g.strokeStyle = '#7c2d12';
      g.lineWidth = 2;
      g.stroke();
    }
    fit(g, String(size), x, y + 4 - h * (who ? 0.25 : 0.6), 20, 11, '#111827');
  }
  g.globalAlpha = 1;
}

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'sunhollow', title: 'Sunhollow', colors: ['#7c4a12', '#1f2a14', '#4d6b2a'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), at: -1, wait: 0, peek: false }),
    head: (s) => `${s.active ? S.foe : S.you} · ${S.turn(Math.min(s.turn + 1, s.total), s.total)}`,
    result: (s) => (!s.over ? null : { won: s.score[0] > s.score[1], stars: starsFor(s), note: S.note(s.score[0], s.score[1]) }),
    tick(s, dt, api) {
      if (s.active !== 1 || s.over) return;
      s.wait += dt;
      if (s.wait < 0.45) return;
      s.wait = 0;
      const a = think(s, s.lv.slip);
      if (a) {
        act(s, a);
        api.play(a.kind === 'fell' ? 'hit' : 'move');
      } else endTurn(s);
    },
    hots(s, api) {
      const mine = s.active === 0 && !s.over;
      const out: Hot[] = CELLS.map((cell, c) => ({
        id: `c${c}`, x: px(c) - R * 0.8, y: py(c) - R * 0.8, w: R * 1.6, h: R * 1.6,
        draw: (g) => {
          const x = px(c);
          const y = py(c);
          const dark = shaded({ ...s, size: s.who[c]! < 0 ? Int8Array.from(s.size, (z, i) => (i === c ? 1 : z)) : s.size }, c, sunAt(s.turn + (s.peek ? 1 : 0)));
          hexPath(g, x, y, R - 1.5);
          g.fillStyle = SOIL[cell.rich]!;
          g.fill();
          if (dark) {
            g.fillStyle = 'rgba(10,15,40,0.45)';
            g.fill();
          }
          g.strokeStyle = c === s.at ? '#fde047' : 'rgba(0,0,0,0.35)';
          g.lineWidth = c === s.at ? 3.5 : 1;
          g.stroke();
          if (s.who[c]! >= 0) tree(g, x, y, s.who[c]!, s.size[c]!, !!s.used[c] && s.who[c] === s.active);
        },
        on: () => (s.at = s.at === c ? -1 : c),
      }));
      const o = s.at >= 0 ? option(s, s.at, 0) : null;
      const label = !o ? S.pick : o.kind === 'seed' ? S.seed(o.cost) : o.kind === 'grow' ? S.grow(o.cost) : S.fell(o.cost, FELL[CELLS[s.at]!.rich]!);
      out.push({ id: 'act', x: 14, y: 500, w: 216, h: 54, label, fill: '#b45309', off: !mine || !o?.ready, on: () => {
        if (!mine || s.at < 0) return;
        if (!o) return api.say(s.who[s.at] === 1 ? S.theirs : s.who[s.at] === 2 ? S.stone : S.none);
        if (act(s, o)) api.play(o.kind === 'fell' ? 'good' : 'move');
        else api.say(s.used[s.at] ? S.used : S.poor);
      } });
      out.push({ id: 'end', x: 238, y: 500, w: 108, h: 54, label: S.end, fill: '#15803d', off: !mine, on: () => mine && endTurn(s) });
      out.push({ id: 'peek', x: 14, y: 562, w: 332, h: 40, label: S.next, picked: s.peek, on: () => (s.peek = !s.peek) });
      return out;
    },
    draw(g, s, api) {
      const [dq, dr] = RAYS[sunAt(s.turn + (s.peek ? 1 : 0))]!;
      const dx = dq + dr / 2;
      const dy = dr * 0.866;
      disc(g, CX - dx * 162, CY - dy * 176, 15 + Math.sin(api.time * 2) * 1.5, '#fde047', '#fb923c', 4);
      ([[14, '#38bdf8', '●'], [238, '#fb923c', '▲']] as const).forEach(([x, col, mark], i) => {
        box(g, x, 450, 108, 42, 8, 'rgba(0,0,0,0.35)', s.active === i ? '#fde047' : col, s.active === i ? 2.5 : 1.2);
        fit(g, `${mark} ${s.score[i]}`, x + 30, 471, 50, 18, col, 'center', 800);
        fit(g, `☀ ${s.light[i]}`, x + 80, 471, 46, 16, '#fde68a');
      });
      fit(g, `${S.score} · ${S.light}`, W / 2, 471, 100, 12, '#e2e8f0');
    },
  };
});
