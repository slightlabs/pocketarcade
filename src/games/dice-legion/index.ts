import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, hexPath, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { attack, canAttack, create, endTurn, GRID, held, ODDS, realm, SHARE, starsFor, think, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  from: number;
  wait: number;
  /** Seconds since the last roll, to show it. */
  shown: number;
}
const R = 20.4;
const X0 = 11;
const Y0 = 50;
const COLORS = ['#3b82f6', '#ef4444', '#eab308', '#a855f7'];
const MARKS = ['●', '▲', '■', '◆'];

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const spot = (c: number) => {
    const [x, y] = GRID.at(c, R);
    return [X0 + x, Y0 + y] as const;
  };
  /** The hex nearest a region's middle carries its number. */
  const middle = (s: State, r: number) => {
    const all = Array.from(s.map.keys()).filter((c) => s.map[c] === r);
    const mx = all.reduce((a, c) => a + spot(c)[0], 0) / all.length;
    const my = all.reduce((a, c) => a + spot(c)[1], 0) / all.length;
    return all.sort((a, b) => Math.hypot(spot(a)[0] - mx, spot(a)[1] - my) - Math.hypot(spot(b)[0] - mx, spot(b)[1] - my))[0]!;
  };
  const roll = (s: View, api: { play(k: 'hit' | 'bad'): void }) => {
    s.shown = 0;
    api.play(s.last!.won ? 'hit' : 'bad');
  };
  return {
    id: 'dice-legion', title: 'Dice Legion', colors: ['#14405c', '#0a1c2a', '#1f5675'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), from: -1, wait: 0, shown: 9 }),
    head: (s) => (s.turn === 0 ? `${S.head(s.round)} · ${S.orders(s.orders)}` : S.foe),
    result: (s) => (s.winner === null || s.shown < 1 ? null : { won: s.winner === 0, stars: starsFor(s), note: s.winner === 0 ? S.won(s.round) : S.lost }),
    tick(s, dt, api) {
      s.shown += dt;
      if (s.turn === 0 || s.winner !== null) return;
      s.wait += dt;
      if (s.wait < 0.75) return;
      s.wait = 0;
      const a = think(s, s.lv.nerve);
      if (a) {
        attack(s, ...a);
        roll(s, api);
      } else {
        endTurn(s);
        if (s.turn !== 0) s.wait = 0.5;
      }
    },
    hots(s, api) {
      const mine = s.turn === 0 && s.winner === null;
      const out: Hot[] = [];
      s.map.forEach((r, c) => {
        if (r < 0) return;
        const [x, y] = spot(c);
        out.push({
          id: `h${c}`, x: x - R * 0.82, y: y - R * 0.75, w: R * 1.64, h: R * 1.5, draw: () => undefined,
          on: () => {
            if (!mine) return;
            if (s.owner[r] === 0) {
              s.from = s.from === r ? -1 : r;
              if (s.dice[r]! < 2) api.say(S.one, 1.2);
            } else if (s.from < 0) api.say(S.pick);
            else if (s.orders < 1) api.say(S.none);
            else if (canAttack(s, s.from, r)) {
              attack(s, s.from, r);
              s.from = s.last!.won && s.dice[r]! > 1 ? r : -1;
              roll(s, api);
            } else api.say(s.dice[s.from]! < 2 ? S.one : S.far);
          },
        });
      });
      const set = s.from >= 0 && s.rally !== s.from;
      out.push({ id: 'rally', x: 14, y: 556, w: 162, h: 50, label: set || s.rally < 0 ? S.rally : S.noRally, off: !mine || (s.from < 0 && s.rally < 0), on: () => {
        if (mine) s.rally = set ? s.from : -1;
      } });
      out.push({ id: 'end', x: 184, y: 556, w: 162, h: 50, label: S.end, fill: '#15803d', off: !mine, on: () => {
        if (!mine) return;
        s.from = -1;
        endTurn(s);
      } });
      return out;
    },
    draw(g, s) {
      s.map.forEach((r, c) => {
        if (r < 0) return;
        const [x, y] = spot(c);
        hexPath(g, x, y, R + 0.6);
        g.fillStyle = COLORS[s.owner[r]!]!;
        g.fill();
        if (r === s.from) {
          g.fillStyle = 'rgba(255,255,255,0.35)';
          g.fill();
        }
      });
      // Borders between regions.
      g.strokeStyle = '#0a1c2a';
      g.lineWidth = 3;
      g.lineCap = 'round';
      s.map.forEach((r, c) => {
        if (r < 0) return;
        const [x, y] = spot(c);
        const sides = [-1, -1, -1, -1, -1, -1];
        for (const t of GRID.near[c]!) {
          const [a, b] = spot(t);
          sides[(Math.round((Math.atan2(b - y, a - x) * 3) / Math.PI) + 6) % 6] = s.map[t]!;
        }
        sides.forEach((t, k) => {
          if (t === r) return;
          const a = (k * Math.PI) / 3;
          g.beginPath();
          g.moveTo(x + R * Math.cos(a - Math.PI / 6), y + R * Math.sin(a - Math.PI / 6));
          g.lineTo(x + R * Math.cos(a + Math.PI / 6), y + R * Math.sin(a + Math.PI / 6));
          g.stroke();
        });
      });
      s.owner.forEach((o, r) => {
        const [x, y] = spot(middle(s, r));
        box(g, x - 16, y - 12, 32, 24, 6, 'rgba(10,20,35,0.82)', r === s.from ? '#fde047' : s.last && s.shown < 1.5 && (s.last.to === r || s.last.from === r) ? '#fff' : undefined, 2);
        fit(g, `${MARKS[o]}${s.dice[r]}`, x, y + 1, 30, 15, '#fff', 'center', 800);
        if (s.rally === r) fit(g, '⚑', x + 18, y - 12, 20, 15, '#fde047');
        if (s.from >= 0 && canAttack(s, s.from, r)) {
          box(g, x - 17, y + 11, 34, 14, 4, '#fde047');
          fit(g, `${Math.round(ODDS[s.dice[s.from]!]![s.dice[r]!]! * 100)}%`, x, y + 18.5, 32, 11, '#111827', 'center', 800);
        }
      });
      // Who holds how much, and the line that wins.
      let x = 14;
      const all = s.owner.length;
      for (let p = 0; p < s.players; p++) {
        const n = held(s, p);
        const w = (332 * n) / all;
        if (n) box(g, x, 390, w - 2, 20, 4, COLORS[p]!);
        if (n) fit(g, `${MARKS[p]} ${n}`, x + w / 2, 401, w, 12);
        x += w;
      }
      box(g, 14 + 332 * SHARE - 1, 385, 3, 30, 1, '#fff');
      if (s.last && s.shown < 2.5) {
        const { rolls, won } = s.last;
        const sums = rolls.map((a) => a.reduce((p, q) => p + q, 0));
        rolls.forEach((a, k) => a.forEach((v, i) => {
          const dx = 20 + i * 20;
          const dy = 428 + k * 26;
          box(g, dx, dy, 18, 18, 4, '#f8fafc', k ? '#b91c1c' : '#1d4ed8', 2);
          fit(g, String(v), dx + 9, dy + 10, 16, 13, '#111827', 'center', 800);
        }));
        fit(g, S.vs(sums[0]!, sums[1]!), 265, 438, 150, 15);
        fit(g, won ? S.took : S.held, 265, 462, 150, 18, won ? '#86efac' : '#fca5a5', 'center', 800);
      }
      disc(g, 22, 514, 7, COLORS[0]!);
      fit(g, S.realm(realm(s, 0)), 36, 515, 200, 15, '#bfdbfe', 'left');
    },
  };
});
