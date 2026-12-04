import { t } from './strings';

/** "Your progress" on the game-over screen: the game's own lines and a chart of recent scores (newest last). */
export function ProgressPanel({ lines, scores }: { lines: string[]; scores: number[] }) {
  if (!lines.length && scores.length < 2) return null;
  const W = 220;
  const H = 48;
  const max = Math.max(1, ...scores);
  const step = scores.length > 1 ? W / (scores.length - 1) : 0;
  const pts = scores.map((s, i) => [i * step, H - 4 - (s / max) * (H - 8)] as const);
  const last = pts[pts.length - 1];
  return (
    <section className="progress" aria-labelledby="progress-title">
      <h3 id="progress-title">{t.progress.heading}</h3>
      {scores.length >= 2 && (
        <svg
          className="progress-chart"
          viewBox={`-4 0 ${W + 8} ${H}`}
          role="img"
          aria-label={t.progress.chart(scores.length, scores[0]!, scores[scores.length - 1]!, Math.max(...scores))}
        >
          <line x1={0} x2={W} y1={H - 4} y2={H - 4} className="axis" />
          <polyline points={pts.map(([x, y]) => `${x},${y}`).join(' ')} />
          {last && <circle cx={last[0]} cy={last[1]} r={4} />}
        </svg>
      )}
      {lines.map((l) => (
        <p key={l} className="small">
          {l}
        </p>
      ))}
    </section>
  );
}
