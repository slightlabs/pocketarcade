import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, hexPath, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { attack, create, endTurn, forecast, GRID, move, obey, reach, starsFor, STATS, supplied, think, unitAt, type State, type Unit } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  pick: Unit | null;
  aim: Unit | null;
  wait: number;
  lines: boolean;
}
const R = 23.6;
const X0 = 6;
const Y0 = 76;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const spot = (c: number) => {
    const [x, y] = GRID.at(c, R);
    return [X0 + x, Y0 + y] as const;
  };
  const mineTowns = (s: State) => s.towns.filter((t) => s.held[t] === 0).length;
  return {
    id: 'frostline', title: 'Frostline', colors: ['#33475b', '#141d28', '#41586f'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), pick: null, aim: null, wait: 0, lines: false }),
    head: (s) => `${s.side ? S.foe : S.you} · ${S.turn(Math.min(s.turn, s.lv.turns), s.lv.turns)}`,
    result: (s) => (s.winner === null ? null : { won: s.winner === 0, stars: starsFor(s), note: s.winner === 0 ? S.won(s.lost) : s.turn > s.lv.turns ? S.time : S.lost }),
    tick(s, dt, api) {
      if (s.side !== 1 || s.winner !== null) return;
      s.wait += dt;
      if (s.wait < 0.55) return;
      s.wait = 0;
      const o = think(s, s.lv.bold);
      if (o) {
        obey(s, o);
        api.play(o.hit ? 'hit' : 'move');
      } else endTurn(s);
    },
    hots(s, api) {
      const mine = s.side === 0 && s.winner === null;
      const u = s.pick;
      const can = mine && u ? reach(s, u) : new Map<number, number>();
      const out: Hot[] = [];
      for (let c = 0; c < s.land.length; c++) {
        if (s.land[c] === 2) continue;
        const [x, y] = spot(c);
        out.push({
          id: `h${c}`, x: x - R * 0.84, y: y - R * 0.75, w: R * 1.68, h: R * 1.5,
          draw: (g) => {
            if (u && c !== u.at && can.has(c)) disc(g, x, y, 5, '#fde047', '#422006', 1);
          },
          on: () => {
            if (!mine) return;
            const at = unitAt(s, c);
            if (at?.side === 0) {
              s.aim = null;
              s.pick = at === u ? null : at;
              if (at.moved && at.fired) api.say(S.done, 1.2);
            } else if (!u) api.say(S.pick);
            else if (at) {
              if (u.fired) api.say(S.done);
              else if (GRID.far(u.at, c) > STATS[u.kind].range) api.say(S.far);
              else if (s.aim !== at) s.aim = at;
              else {
                attack(s, u, at);
                api.play('hit');
                s.pick = s.aim = null;
              }
            } else if (move(s, u, c)) {
              s.aim = null;
              api.play('move');
            } else api.say(u.moved ? S.done : S.far);
          },
        });
      }
      out.push({ id: 'line', x: 14, y: 566, w: 130, h: 50, label: S.line, picked: s.lines, on: () => (s.lines = !s.lines) });
      out.push({ id: 'end', x: 152, y: 566, w: 194, h: 50, label: S.end, fill: '#15803d', off: !mine, on: () => {
        if (!mine) return;
        s.pick = s.aim = null;
        endTurn(s);
      } });
      return out;
    },
    draw(g, s) {
      const n = mineTowns(s);
      fit(g, n === s.towns.length ? S.hold : S.towns(n, s.towns.length), W / 2, 58, 330, 15, n === s.towns.length ? '#86efac' : '#fde68a');
      const fed = s.lines ? [supplied(s, 0), supplied(s, 1)] : null;
      for (let c = 0; c < s.land.length; c++) {
        const [x, y] = spot(c);
        hexPath(g, x, y, R - 0.8);
        g.fillStyle = s.land[c] === 2 ? '#7dd3fc' : s.held[c] ? '#e3c9c4' : '#cbd9ea';
        g.fill();
        if (fed && s.land[c] !== 2 && fed[s.held[c]!]!.has(c)) {
          g.fillStyle = s.held[c] ? 'rgba(220,38,38,0.35)' : 'rgba(37,99,235,0.4)';
          g.fill();
        }
        if (s.land[c] === 1) for (const [dx, dy] of [[-9, 4], [8, 6], [0, -7]] as const) {
          g.beginPath();
          g.moveTo(x + dx, y + dy - 8);
          g.lineTo(x + dx + 5, y + dy + 4);
          g.lineTo(x + dx - 5, y + dy + 4);
          g.fillStyle = '#3f7055';
          g.fill();
        } else if (s.land[c] === 2) stroke(g, '#e0f2fe', 2, x - 9, y + 2, x - 2, y - 4, x + 4, y + 3, x + 10, y - 2);
        else if (s.land[c] === 3) fit(g, '★', x, y + (unitAt(s, c) ? -15 : 1), 40, unitAt(s, c) ? 13 : 24, s.held[c] ? '#b91c1c' : '#1d4ed8');
        const d = s.depots.indexOf(c);
        if (d >= 0) fit(g, '⌂', x, y + (unitAt(s, c) ? -15 : 1), 40, unitAt(s, c) ? 14 : 26, d ? '#b91c1c' : '#1d4ed8', 'center', 900);
      }
    },
    over(g, s) {
      for (const u of s.units) {
        const [x, y] = spot(u.at);
        const tired = u.side === s.side && u.moved && u.fired;
        g.globalAlpha = tired ? 0.65 : 1;
        box(g, x - 14, y - 10, 28, 24, 5, u.side ? '#b91c1c' : '#1d4ed8', u === s.pick || u === s.aim ? '#fde047' : '#fff', u === s.pick || u === s.aim ? 3 : 1.2);
        if (u.kind === 'i') box(g, x - 9, y - 5, 5, 12, 1, '#fff');
        else if (u.kind === 't') fit(g, '◆', x - 6, y + 2, 20, 15);
        else disc(g, x - 6, y + 1, 4.5, '#fff');
        fit(g, String(u.hp), x + 6, y + 2, 16, 13, '#fff', 'center', 800);
        g.globalAlpha = 1;
        if (!u.fed) {
          disc(g, x + 14, y - 10, 7, '#fde047', '#7c2d12');
          fit(g, '!', x + 14, y - 9, 10, 12, '#7c2d12', 'center', 900);
        }
      }
      box(g, 14, 478, 332, 76, 10, 'rgba(0,0,0,0.35)');
      const u = s.pick;
      if (!u) return fit(g, S.pick, W / 2, 516, 310, 15, '#cbd5e1');
      fit(g, `${S.kinds[u.kind]} · ${S.hp(u.hp)}${u.fed ? '' : ` · ${S.cut}`}`, W / 2, 500, 310, 16, u.fed ? '#fff' : '#fde047');
      if (s.aim && s.units.includes(s.aim)) fit(g, S.fc(...forecast(s, u, s.aim)), W / 2, 530, 310, 15, '#fca5a5');
    },
  };
});
