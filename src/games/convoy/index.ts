import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type G, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { C, create, DIRS, endTurn, go, HULL, isEscort, isFoe, R, reach, result, sail, shipAt, strike, struck, type Kind, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  pick: number;
  /** The fleet as it stood when the turn began. */
  undo: string;
}
const U = 44;
const X0 = 26;
const Y0 = 72;
const HUE: Record<Kind, string> = { cargo: '#fbbf24', gun: '#60a5fa', tug: '#34d399', cruiser: '#c4b5fd', raider: '#ef4444', sniper: '#f472b6', brute: '#7f1d1d' };
const at = (c: number) => [X0 + (c % C) * U + U / 2, Y0 + Math.floor(c / C) * U + U / 2] as const;

function ship(g: G, kind: Kind, x: number, y: number): void {
  const wide = kind === 'cargo' || kind === 'brute' ? 12 : kind === 'cruiser' ? 10.5 : 8.5;
  const down = isFoe(kind) ? -1 : 1;
  g.beginPath();
  g.moveTo(x, y - 18 * down);
  g.quadraticCurveTo(x + wide * 1.2, y - 6 * down, x + wide, y + 13 * down);
  g.lineTo(x - wide, y + 13 * down);
  g.quadraticCurveTo(x - wide * 1.2, y - 6 * down, x, y - 18 * down);
  g.fillStyle = HUE[kind];
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = '#0f172a';
  g.stroke();
  if (kind === 'cargo') {
    box(g, x - 7, y - 5, 14, 6, 1, '#b45309');
    box(g, x - 7, y + 3, 14, 6, 1, '#0e7490');
  } else if (kind === 'gun' || kind === 'sniper') {
    disc(g, x, y + 2, 4.5, '#0f172a');
    stroke(g, '#0f172a', 3, x, y + 2, x, y - 12 * down);
  } else if (kind === 'tug') {
    box(g, x - 5, y - 4, 10, 9, 2, '#fff', '#0f172a', 1.5);
    stroke(g, '#0f172a', 3, x - 6, y - 12, x + 6, y - 12);
  } else if (kind === 'cruiser') {
    disc(g, x, y - 5, 3.5, '#0f172a');
    disc(g, x, y + 6, 3.5, '#0f172a');
  } else stroke(g, '#fff', 2.5, x - 4, y - 4, x + 4, y + 4, x, y, x + 4, y - 4, x - 4, y + 4);
}

const save = (s: State) => JSON.stringify({ ships: s.ships, sunk: s.sunk });

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'convoy', title: 'Convoy', colors: ['#0f3a52', '#071723', '#1c587a'], names: S.names, rules: S.rules,
    create: (level, attempt) => {
      const s = create(level, attempt + 1);
      return { ...s, pick: s.ships.find((o) => isEscort(o.kind))!.id, undo: save(s) };
    },
    head: (s) => S.head(s.saved, s.lv.need),
    result: (s) => {
      const r = result(s);
      return r && { ...r, note: r.won ? S.won(s.saved) : S.lost };
    },
    hots(s, api) {
      const me = s.ships.find((o) => o.id === s.pick);
      const mine = me && isEscort(me.kind) ? me : undefined;
      const open = new Set(mine && !mine.moved && !mine.acted ? reach(s, mine) : []);
      // What the chosen escort could act on from where it stands. Only a tug touches friends.
      const marks = new Map<number, number>();
      if (mine && !mine.acted) for (let d = 0; d < 4; d++) {
        const t = struck(s, mine.kind, mine.at, d);
        if (t && (isFoe(t.kind) || (mine.kind === 'tug' && t.kind === 'cargo'))) marks.set(t.at, d);
      }
      const out: Hot[] = Array.from({ length: C * R }, (_, c): Hot => {
        const [x, y] = at(c);
        return {
          id: `c${c}`, x: x - U / 2, y: y - U / 2, w: U, h: U,
          draw: (g) => {
            const o = shipAt(s, c);
            if (open.has(c) && !o) box(g, x - 20, y - 20, 40, 40, 6, 'rgba(96,165,250,0.35)', 'rgba(191,219,254,0.5)', 1);
            if (s.rocks[c]) {
              disc(g, x - 5, y + 4, 12, '#64748b', '#334155');
              disc(g, x + 8, y - 2, 9, '#94a3b8', '#334155');
            }
            if (s.coming.some((k) => k.at === c)) for (let k = 0; k < 3; k++) {
              const t = (api.time * 0.8 + k / 3) % 1;
              g.beginPath();
              g.arc(x + (k - 1) * 9, y + 8 - t * 16, 3 + t * 3, 0, 7);
              g.lineWidth = 2;
              g.strokeStyle = `rgba(254,202,202,${1 - t})`;
              g.stroke();
            }
            if (!o) return;
            g.save();
            if (o.acted) g.globalAlpha = 0.6;
            ship(g, o.kind, x, y + (o.kind === 'cargo' ? Math.sin(api.time * 2 + o.id) : 0));
            g.restore();
            for (let k = 0; k < HULL[o.kind]; k++) box(g, x - HULL[o.kind] * 3.5 + k * 7, y + 15, 6, 5, 1, k < o.hull ? (isFoe(o.kind) ? '#fca5a5' : '#86efac') : '#1e293b', '#0f172a', 0.8);
            if (o.id === s.pick) box(g, x - 21, y - 21, 42, 42, 7, 'rgba(0,0,0,0)', '#fde047', 3);
            if (marks.has(c)) {
              g.beginPath();
              g.arc(x, y, 19, 0, 7);
              g.lineWidth = 3;
              g.strokeStyle = '#fde047';
              g.stroke();
            }
          },
          on: () => {
            const o = shipAt(s, c);
            const d = marks.get(c);
            if (mine && d !== undefined) {
              const foe = isFoe(o!.kind);
              strike(s, mine.id, d);
              api.play(foe ? 'hit' : 'move');
            } else if (o) s.pick = o.id;
            else if (mine && open.has(c)) {
              sail(s, mine.id, c);
              api.play('move');
            } else api.say(!mine ? S.pick : mine.moved || mine.acted ? S.spent : S.none, 1.2);
          },
        };
      });
      out.push({ id: 'undo', x: 10, y: 572, w: 130, h: 50, label: S.undo, off: save(s) === s.undo, on: () => {
        Object.assign(s, JSON.parse(s.undo));
        api.play('move');
      } });
      out.push({ id: 'end', x: 150, y: 572, w: 200, h: 50, label: S.end, fill: '#15803d', on: () => {
        const was = s.saved;
        const lost = s.sunk;
        endTurn(s);
        s.undo = save(s);
        if (!s.ships.some((o) => o.id === s.pick && isEscort(o.kind))) s.pick = s.ships.find((o) => isEscort(o.kind))?.id ?? -1;
        api.play(s.sunk > lost ? 'bad' : s.saved > was ? 'good' : 'move');
      } });
      return out;
    },
    draw(g, s, api) {
      fit(g, S.turn(s.turn), 14, 58, 100, 14, '#bae6fd', 'left');
      fit(g, S.sunk(s.sunk, s.lv.cargo - s.lv.need), W - 14, 58, 220, 14, s.sunk ? '#fca5a5' : '#bae6fd', 'right');
      box(g, X0 - 4, Y0 - 4, C * U + 8, R * U + 8, 8, '#0e7490');
      for (let c = 0; c < C * R; c++) {
        const [x, y] = at(c);
        box(g, x - U / 2 + 0.5, y - U / 2 + 0.5, U - 1, U - 1, 3, (c + Math.floor(c / C)) % 2 ? '#11698a' : '#136f92');
        if (c < C) fit(g, '▲', x, y - 14, 20, 10, 'rgba(134,239,172,0.7)');
      }
      for (let k = 0; k < 9; k++) {
        const x = X0 + 8 + ((k * 83) % 280);
        const y = Y0 + 14 + ((k * 137) % 370) + Math.sin(api.time + k) * 2;
        stroke(g, 'rgba(255,255,255,0.13)', 2, x, y, x + 6, y - 3, x + 12, y);
      }
      const o = s.ships.find((x) => x.id === s.pick);
      box(g, 10, 486, W - 20, 34, 8, 'rgba(0,0,0,0.35)');
      fit(g, o ? S.ship[o.kind] : S.pick, W / 2, 504, 328, 15);
      // The fleet at a glance: who can still do something.
      s.ships.filter((x) => isEscort(x.kind)).forEach((x, i) => {
        disc(g, 30 + i * 50, 546, 6, HUE[x.kind], '#0f172a', 1.5);
        box(g, 40 + i * 50, 541, 9, 9, 2, x.moved || x.acted ? '#1e293b' : '#93c5fd');
        box(g, 51 + i * 50, 541, 9, 9, 2, x.acted ? '#1e293b' : '#fca5a5');
      });
    },
    over(g, s, api) {
      for (const o of s.ships) if (isFoe(o.kind) && o.dir >= 0) {
        const t = struck(s, o.kind, o.at, o.dir);
        const end = t?.at ?? go(o.at, o.dir);
        if (end < 0) continue;
        const [x, y] = at(o.at);
        const [p, q] = at(end);
        const [dx, dy] = DIRS[o.dir]!;
        const bx = p - dx * 12;
        const by = q - dy * 12;
        const col = t ? '#ff5252' : 'rgba(255,82,82,0.55)';
        stroke(g, '#3f0a0a', 7, x + dx * 14, y + dy * 14, bx, by);
        stroke(g, col, 4, x + dx * 14, y + dy * 14, bx, by);
        stroke(g, col, 4, bx - dx * 7 - dy * 6, by - dy * 7 - dx * 6, bx, by, bx - dx * 7 + dy * 6, by - dy * 7 + dx * 6);
        if (t && !isFoe(t.kind)) {
          g.beginPath();
          g.arc(p, q, 20 + Math.sin(api.time * 6), 0, 7);
          g.lineWidth = 2;
          g.strokeStyle = '#ff5252';
          g.stroke();
        }
      }
    },
  };
});
