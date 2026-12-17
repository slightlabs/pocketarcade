import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { create, legal, PASS, play, starsFor, thinker, winner, type State } from './logic';
import { STRINGS } from './strings';

interface View {
  s: State;
  /** Earlier positions, for undo. */
  past: State[];
  mind: ReturnType<typeof thinker> | null;
  wait: number;
  sure: boolean;
}
const Y0 = 92;
const SIZE = 340;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const copy = (s: State): State => ({ ...s, b: s.b.slice(), took: [...s.took] });
  return {
    id: 'nine-stones', title: 'Nine Stones', colors: ['#2f4a3a', '#101c16', '#3f6650'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ s: create(level, attempt + 1), past: [], mind: null, wait: 0, sure: false }),
    head: ({ s }) => (s.turn === 1 ? S.you : S.foe),
    result: ({ s, wait }) => {
      const w = winner(s);
      // Leave a moment to see the last stone and the count.
      if (!w || wait < 1.6) return null;
      const note = s.lv.take ? S.caught(s.took[0], s.took[1]) : S.score(s.score![0], s.score![1]);
      return { won: w === 1, stars: w === 1 ? starsFor(s) : 0, note };
    },
    tick(v, dt, api) {
      const { s } = v;
      v.wait += dt;
      if (s.over || s.turn === 1) return;
      v.mind ??= thinker(s, s.lv.reads);
      const c = v.mind.work(8);
      if (c === null || v.wait < 0.5) return;
      const took = s.took[1];
      play(s, c);
      v.mind = null;
      v.wait = 0;
      if (c === PASS) api.say(S.passed);
      api.play(s.took[1] > took ? 'hit' : 'move');
    },
    hots(v, api) {
      const { s } = v;
      const u = SIZE / s.n;
      const x0 = (W - SIZE) / 2;
      const mine = s.turn === 1 && !s.over;
      const go = (c: number) => {
        const before = copy(s);
        const took = s.took[0];
        if (!play(s, c)) return false;
        v.past.push(before);
        v.wait = 0;
        v.sure = false;
        api.play(s.took[0] > took ? 'good' : 'move');
        return true;
      };
      const out: Hot[] = Array.from(s.b, (p, c): Hot => ({
        id: `c${c}`, x: x0 + (c % s.n) * u, y: Y0 + Math.floor(c / s.n) * u, w: u, h: u,
        draw: (g, b) => {
          const x = b.x + u / 2;
          const y = b.y + u / 2;
          if (p) {
            disc(g, x + 1, y + 2, u * 0.45, 'rgba(0,0,0,0.3)');
            disc(g, x, y, u * 0.45, p === 1 ? '#111827' : '#f8fafc', p === 1 ? '#4b5563' : '#94a3b8');
            if (c === s.last) disc(g, x, y, u * 0.14, 'rgba(0,0,0,0)', p === 1 ? '#fff' : '#111827', 2);
          } else if (c === s.ko) box(g, x - 5, y - 5, 10, 10, 1, 'rgba(0,0,0,0)', '#991b1b', 2);
          if (s.own?.[c]) box(g, x - 5, y - 5, 10, 10, 2, s.own[c] === 1 ? '#111827' : '#f8fafc', s.own[c] === 1 ? '#f8fafc' : '#111827');
        },
        on: () => {
          if (mine && !go(c)) api.say(c === s.ko ? S.ko : S.bad);
        },
      }));
      if (!s.lv.take) out.push({ id: 'pass', x: 30, y: 520, w: 145, h: 50, label: S.pass, off: !mine, on: () => {
        if (!mine) return;
        if (!v.sure && s.last !== PASS && s.b.some((_, c) => legal(s, c))) {
          v.sure = true;
          api.say(S.sure);
        } else go(PASS);
      } });
      out.push({ id: 'undo', x: s.lv.take ? 107 : 185, y: 520, w: 145, h: 50, label: S.undo, off: !mine || !v.past.length, on: () => {
        if (mine && v.past.length) v.s = v.past.pop()!;
      } });
      return out;
    },
    draw(g, { s }) {
      const u = SIZE / s.n;
      const x0 = (W - SIZE) / 2;
      fit(g, s.lv.take ? S.take(s.lv.take) : S.full(s.lv.komi), W / 2, 66, 330, 15, '#fde68a');
      box(g, x0, Y0, SIZE, SIZE, 8, '#dcb46c', '#8a6a33', 3);
      for (let i = 0; i < s.n; i++) {
        const p = u / 2 + i * u;
        stroke(g, '#5b431c', 1.4, x0 + u / 2, Y0 + p, x0 + SIZE - u / 2, Y0 + p);
        stroke(g, '#5b431c', 1.4, x0 + p, Y0 + u / 2, x0 + p, Y0 + SIZE - u / 2);
      }
      for (const i of s.n === 9 ? [20, 24, 40, 56, 60] : s.n === 7 ? [16, 18, 24, 30, 32] : [12]) disc(g, x0 + ((i % s.n) + 0.5) * u, Y0 + (Math.floor(i / s.n) + 0.5) * u, 3.5, '#5b431c');
      fit(g, S.took(s.took[0], s.took[1]), W / 2, 468, 330, 16);
    },
  };
});
