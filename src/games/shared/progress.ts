import type { RunRecord } from './contract';

/**
 * Helpers for games that report progress (see GameContext.onProgress). A run's
 * stats count answers per topic as `ok:<topic>` and `miss:<topic>`, and time
 * spent as `t:<topic>` in tenths of a second.
 */

/** Counts for the current run. */
export function createTally() {
  const stats: Record<string, number> = {};
  const add = (key: string, n = 1) => {
    stats[key] = (stats[key] ?? 0) + n;
  };
  return {
    stats,
    add,
    answer(topic: string, right: boolean, seconds?: number) {
      add(`${right ? 'ok' : 'miss'}:${topic}`);
      if (seconds !== undefined) add(`t:${topic}`, Math.round(seconds * 10));
    },
  };
}

export interface Skill {
  topic: string;
  tries: number;
  /** Share answered right, 0–1. */
  rate: number;
  /** Average seconds per answer, if timed. */
  secs: number | null;
}

/** Per-topic results over the given runs, for topics tried at least `minTries` times. */
export function skills(runs: Pick<RunRecord, 'stats'>[], minTries = 4): Skill[] {
  const sum: Record<string, { ok: number; miss: number; t: number; timed: boolean }> = {};
  for (const r of runs) {
    for (const [key, n] of Object.entries(r.stats)) {
      const [kind, topic] = key.split(/:(.*)/s) as [string, string | undefined];
      if (!topic || (kind !== 'ok' && kind !== 'miss' && kind !== 't')) continue;
      const s = (sum[topic] ??= { ok: 0, miss: 0, t: 0, timed: false });
      if (kind === 't') {
        s.t += n;
        s.timed = true;
      } else s[kind] += n;
    }
  }
  return Object.entries(sum)
    .map(([topic, s]) => {
      const tries = s.ok + s.miss;
      return { topic, tries, rate: tries ? s.ok / tries : 0, secs: s.timed && tries ? s.t / 10 / tries : null };
    })
    .filter((s) => s.tries >= minTries);
}

/** Topics answered right less than `below` of the time, weakest first. */
export const weakest = (list: Skill[], below = 0.85, n = 2) =>
  list.filter((s) => s.rate < below).sort((a, b) => a.rate - b.rate || b.tries - a.tries).slice(0, n);

/** Timed topics, slowest first. */
export const slowest = (list: Skill[], n = 2) =>
  list.filter((s) => s.secs !== null).sort((a, b) => b.secs! - a.secs!).slice(0, n);

/** Topics answered right most often (and most often tried), best first. */
export const strongest = (list: Skill[], n = 2) => [...list].sort((a, b) => b.rate - a.rate || b.tries - a.tries).slice(0, n);

/** Average of the last `window` values, rounded; null with none. */
export function recentAverage(values: number[], window = 5): number | null {
  const v = values.slice(-window);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}

/** Shared progress sentences. Each game supplies its own topic names. */
const en = {
  compare: (what: string, n: number, avg: number | null) =>
    avg === null
      ? `${what}: ${n}. Play again to start seeing your trend.`
      : n > avg
        ? `${what}: ${n}, up on your recent average of ${avg}.`
        : n < avg
          ? `${what}: ${n} (your recent average is ${avg}).`
          : `${what}: ${n}, level with your recent average.`,
  practise: (topics: string[]) => `Worth practising: ${list(topics, 'and')}.`,
  slowest: (topics: string[]) => `Takes you longest: ${list(topics, 'and')}.`,
  strong: (topics: string[]) => `Going well: ${list(topics, 'and')}.`,
  pct: (rate: number) => `${Math.round(rate * 100)}% right`,
  secs: (s: number) => `${s.toFixed(1)} s each`,
};

const es: typeof en = {
  compare: (what, n, avg) =>
    avg === null
      ? `${what}: ${n}. Vuelve a jugar para ver tu evolución.`
      : n > avg
        ? `${what}: ${n}, por encima de tu media reciente (${avg}).`
        : n < avg
          ? `${what}: ${n} (tu media reciente es ${avg}).`
          : `${what}: ${n}, igual que tu media reciente.`,
  practise: (topics) => `Para practicar: ${list(topics, 'y')}.`,
  slowest: (topics) => `Lo que más tiempo te lleva: ${list(topics, 'y')}.`,
  strong: (topics) => `Lo que mejor te sale: ${list(topics, 'y')}.`,
  pct: (rate) => `${Math.round(rate * 100)} % de aciertos`,
  secs: (s) => `${s.toFixed(1).replace('.', ',')} s cada una`,
};

const zh: typeof en = {
  compare: (what, n, avg) =>
    avg === null
      ? `${what}：${n}。再玩几次就能看到变化趋势。`
      : n > avg
        ? `${what}：${n}，高于近期平均 ${avg}。`
        : n < avg
          ? `${what}：${n}（近期平均 ${avg}）。`
          : `${what}：${n}，与近期平均持平。`,
  practise: (topics) => `值得练习：${topics.join('、')}。`,
  slowest: (topics) => `最花时间：${topics.join('、')}。`,
  strong: (topics) => `掌握得好：${topics.join('、')}。`,
  pct: (rate) => `正确率 ${Math.round(rate * 100)}%`,
  secs: (s) => `每题 ${s.toFixed(1)} 秒`,
};

function list(items: string[], and: string): string {
  return items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;
}

export const PROGRESS_WORDS = { en, es, zh };
export type ProgressWords = typeof en;

/**
 * The usual second line: what to practise (weakest topics), else what takes
 * longest (timed games), else what's going well. Null until there's enough data.
 */
export function skillLine(list: Skill[], w: ProgressWords, name: (topic: string) => string): string | null {
  const weak = weakest(list);
  if (weak.length) return w.practise(weak.map((s) => `${name(s.topic)} (${w.pct(s.rate)})`));
  const slow = slowest(list);
  if (slow.length >= 2) return w.slowest(slow.map((s) => `${name(s.topic)} (${w.secs(s.secs!)})`));
  const strong = strongest(list);
  return strong.length ? w.strong(strong.map((s) => name(s.topic))) : null;
}
