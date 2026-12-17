import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Api, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { charge, create, endTurn, far, HULL, moves, N, ping, sail, starsFor, THROW, type Event, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  ship: number;
  aiming: boolean;
  /** Which submarines' squares to show. */
  show: boolean[];
  fx: { e: Event; t: number }[];
  heard: string;
}
const X0 = 9;
const Y0 = 52;
const U = 38;
const TINT = ['#f87171', '#fbbf24', '#c084fc'];
const NAMES = ['A', 'B', 'C'];
const mid = (c: number) => [X0 + (c % N) * U + U / 2, Y0 + Math.floor(c / N) * U + U / 2] as const;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const tell = (s: View, e: Event | null, api: Api) => {
    if (!e) return;
    s.fx.push({ e, t: 0 });
    if (e.kind === 'ping') {
      const all = e.heard.flatMap((d, i) => (d === null ? [] : [`${NAMES[i]}: ${[S.near, S.far, S.none][d - 1]}`]));
      s.heard = all.join('  ·  ');
      api.play('move');
    } else if (e.kind === 'charge') {
      const best = Math.max(...e.hits);
      api.say(best === 2 ? S.hit : best === 1 ? S.close : S.miss);
      api.play(best ? 'good' : 'hit');
    } else {
      api.say(`${NAMES[e.sub]}: ${e.hit ? S.shot : S.dodge}`, 3);
      api.play('bad');
    }
  };
  /** Move on to a ship that still has something to do. */
  const after = (s: View) => {
    s.aiming = false;
    if (!s.ships[s.ship]!.acted) return;
    const i = s.ships.findIndex((x) => x.hp > 0 && !x.acted);
    if (i >= 0) s.ship = i;
  };
  return {
    id: 'deep-signal', title: 'Deep Signal', colors: ['#0c3b52', '#04141d', '#14536f'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), ship: 0, aiming: false, show: [true, true, true], fx: [], heard: '' }),
    head: (s) => S.turn(Math.min(s.turn, s.lv.turns), s.lv.turns),
    result: (s) => (s.winner === null || s.fx.length ? null : { won: s.winner, stars: starsFor(s), note: s.winner ? S.won(s.turn) : s.ships.some((x) => x.hp > 0) ? S.time : S.lost }),
    tick(s, dt) {
      for (const f of s.fx) f.t += dt;
      s.fx = s.fx.filter((f) => f.t < 1.1);
    },
    hots(s, api) {
      const live = s.winner === null;
      const x = s.ships[s.ship]!;
      const can = live && !s.aiming ? moves(s, s.ship) : new Set<number>();
      const out: Hot[] = [];
      s.land.forEach((isle, c) => {
        if (isle) return;
        const [cx, cy] = mid(c);
        out.push({
          id: `c${c}`, x: cx - U / 2, y: cy - U / 2, w: U, h: U,
          draw: (g) => {
            if (s.aiming && far(c, x.at) <= THROW) box(g, cx - U / 2 + 2, cy - U / 2 + 2, U - 4, U - 4, 6, 'rgba(251,146,60,0.25)', '#fb923c', 2);
            else if (can.has(c) && c !== x.at) disc(g, cx, cy, 3.5, '#e0f2fe');
          },
          on: () => {
            if (!live) return;
            const i = s.ships.findIndex((b) => b.hp > 0 && b.at === c);
            if (s.aiming) {
              const e = charge(s, s.ship, c);
              if (!e) return api.say(S.aim);
              tell(s, e, api);
              after(s);
            } else if (i >= 0) s.ship = i;
            else if (sail(s, s.ship, c)) api.play('move');
            else api.say(S.reach, 1.4);
          },
        });
      });
      s.subs.forEach((u, i) => out.push({ id: `sub${i}`, x: 12 + i * 113, y: 402, w: 110, h: 40, label: `${NAMES[i]} · ${u.hp > 0 ? S.cells(u.maybe.size) : S.sunk}`, fill: '#0b2a3a', picked: s.show[i]! && u.hp > 0 && s.subs.length > 1, on: () => (s.show[i] = !s.show[i]) }));
      out.push({ id: 'ping', x: 12, y: 500, w: 164, h: 54, label: S.ping, fill: '#0369a1', off: !live || x.acted, on: () => {
        if (x.acted) return api.say(S.acted);
        tell(s, ping(s, s.ship), api);
        after(s);
      } });
      out.push({ id: 'charge', x: 184, y: 500, w: 164, h: 54, label: S.charge, fill: '#b45309', picked: s.aiming, off: !live || x.acted, on: () => {
        if (x.acted) return api.say(S.acted);
        s.aiming = !s.aiming;
        if (s.aiming) api.say(S.aim);
      } });
      out.push({ id: 'end', x: 12, y: 562, w: 336, h: 50, label: S.end, fill: '#15803d', off: !live, on: () => {
        if (!live) return;
        s.heard = '';
        for (const e of endTurn(s)) tell(s, e, api);
        s.aiming = false;
        if (s.ships[s.ship]!.hp <= 0) s.ship = Math.max(0, s.ships.findIndex((b) => b.hp > 0));
      } });
      return out;
    },
    draw(g, s) {
      box(g, X0 - 3, Y0 - 3, U * N + 6, U * N + 6, 6, '#062838', '#14536f');
      for (let c = 0; c < N * N; c++) {
        const [x, y] = mid(c);
        box(g, x - U / 2 + 0.7, y - U / 2 + 0.7, U - 1.4, U - 1.4, 3, '#0e4460');
        s.subs.forEach((u, i) => {
          if (u.hp <= 0 || !s.show[i] || !u.maybe.has(c)) return;
          const sure = u.maybe.size <= 3;
          g.globalAlpha = sure ? 0.95 : Math.max(0.5, 0.85 - u.maybe.size / 90);
          const w = (U - 6) / s.subs.length;
          box(g, x - U / 2 + 3 + i * w, y - U / 2 + 3, w - 1, U - 6, 3, TINT[i]!);
          if (u.maybe.size <= 20) fit(g, NAMES[i]!, x - U / 2 + 3 + (i + 0.5) * w, y, w, 13, '#111827');
          g.globalAlpha = 1;
        });
        if (s.land[c]) {
          disc(g, x, y + 1, U * 0.42, '#d6b97a');
          disc(g, x - 2, y - 1, U * 0.29, '#4d7c3a');
        }
      }
      fit(g, s.heard || S.pick, W / 2, 468, 336, 16, s.heard ? '#7dd3fc' : '#94a3b8');
    },
    over(g, s) {
      s.ships.forEach((b, i) => {
        if (b.hp <= 0) return;
        const [x, y] = mid(b.at);
        if (i === s.ship) disc(g, x, y, U * 0.47, 'rgba(0,0,0,0)', '#fde047', 3);
        g.globalAlpha = b.acted && b.moved ? 0.65 : 1;
        g.beginPath();
        g.moveTo(x - 14, y - 2);
        g.lineTo(x + 14, y - 2);
        g.lineTo(x + 9, y + 8);
        g.lineTo(x - 10, y + 8);
        g.closePath();
        g.fillStyle = '#e2e8f0';
        g.fill();
        box(g, x - 6, y - 9, 11, 8, 2, b.acted ? '#64748b' : '#38bdf8');
        for (let k = 0; k < HULL; k++) disc(g, x - 8 + k * 8, y + 13, 2.6, k < b.hp ? '#4ade80' : '#7f1d1d');
        g.globalAlpha = 1;
      });
      for (const { e, t } of s.fx) {
        g.globalAlpha = Math.max(0, 1 - t);
        if (e.kind === 'ping') {
          const [x, y] = mid(s.ships[e.ship]!.at);
          disc(g, x, y, 10 + t * 150, 'rgba(0,0,0,0)', '#7dd3fc', 3);
        } else if (e.kind === 'charge') {
          const [x, y] = mid(e.at);
          disc(g, x, y, 8 + t * 40, 'rgba(255,255,255,0.35)', '#fff', 3);
        } else {
          const [x, y] = mid(e.from);
          const [a, b] = mid(s.ships[e.ship]!.at);
          stroke(g, '#fff', 4, x, y, x + (a - x) * Math.min(1, t * 2.5), y + (b - y) * Math.min(1, t * 2.5));
          if (e.hit && t > 0.4) disc(g, a, b, 22, '#ef4444');
        }
        g.globalAlpha = 1;
      }
    },
  };
});
