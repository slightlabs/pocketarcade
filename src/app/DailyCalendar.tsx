import { useState } from 'react';
import { dailyKey, localized } from '../registry';
import { dailyLabel, FIRST_DAY, parseDay } from '../games/shared/daily';
import { getBestScore } from '../storage/scores';
import { dayKey, getStreak } from '../storage/streaks';
import { dailyGames, isDailyDone } from './dailyStatus';
import { Preview } from './Preview';
import { href } from './router';
import { locale, t } from './strings';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** All the days of a month, padded so the first falls under its weekday (Monday first). */
function monthCells(year: number, month: number): (string | null)[] {
  const first = new Date(year, month, 1);
  const pad = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = new Array<null>(pad).fill(null);
  for (let d = 1; d <= days; d++) cells.push(dayKey(new Date(year, month, d)));
  return cells;
}

export function DailyCalendar() {
  const today = dayKey(new Date());
  const now = new Date();
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState(today);
  const list = dailyGames().map((g) => localized(g, locale));
  const first = parseDay(FIRST_DAY)!;
  const canPrev = view.year * 12 + view.month > first.getFullYear() * 12 + first.getMonth();
  const canNext = view.year * 12 + view.month < now.getFullYear() * 12 + now.getMonth();
  const shift = (d: number) => {
    const m = view.year * 12 + view.month + d;
    setView({ year: Math.floor(m / 12), month: m % 12 });
  };
  const monthName = new Date(view.year, view.month, 1).toLocaleDateString(document.documentElement.lang || undefined, { month: 'long', year: 'numeric' });
  const selName = dailyLabel(parseDay(selected)!);
  const streak = getStreak('daily');

  return (
    <main id="main" className="page calendar-page">
      <h1>{t.calendarTitle}</h1>
      <p className="muted">
        {t.calendarIntro}
        {streak.count > 0 && <> {t.dailyStreak(streak.count)}.</>}
      </p>

      <div className="cal-head">
        <button type="button" className="btn btn-ghost icon-btn" onClick={() => shift(-1)} disabled={!canPrev} aria-label={t.prevMonth}>
          ‹
        </button>
        <h2 aria-live="polite">{monthName}</h2>
        <button type="button" className="btn btn-ghost icon-btn" onClick={() => shift(1)} disabled={!canNext} aria-label={t.nextMonth}>
          ›
        </button>
      </div>

      <div className="cal-grid" role="group" aria-label={monthName}>
        {WEEKDAYS.map((w) => (
          <span key={w} className="cal-weekday" aria-hidden="true">
            {w.slice(0, 2)}
          </span>
        ))}
        {monthCells(view.year, view.month).map((day, i) => {
          if (!day) return <span key={`pad-${i}`} />;
          const open = day >= FIRST_DAY && day <= today;
          const done = open ? list.filter((g) => isDailyDone(day, g.id)).length : 0;
          const label = `${dailyLabel(parseDay(day)!)}${open ? `: ${t.doneCount(done, list.length)}` : ''}`;
          return (
            <button
              key={day}
              type="button"
              className={`cal-day${day === selected ? ' on' : ''}${day === today ? ' today' : ''}${done === list.length ? ' all' : ''}`}
              disabled={!open}
              aria-pressed={day === selected}
              aria-label={label}
              onClick={() => setSelected(day)}
            >
              <span className="cal-num">{Number(day.slice(8))}</span>
              {open && (
                <span className="cal-dots" aria-hidden="true">
                  {list.map((g) => (
                    <i key={g.id} className={isDailyDone(day, g.id) ? 'done' : undefined} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <section aria-labelledby="day-h" className="cal-day-panel">
        <h2 id="day-h">
          {selected === today ? t.dailyHeading : t.dayPuzzles(selName)}
          <span className="muted small"> · {t.doneCount(list.filter((g) => isDailyDone(selected, g.id)).length, list.length)}</span>
        </h2>
        <ul className="cal-games">
          {list.map((g) => {
            const done = isDailyDone(selected, g.id);
            const best = getBestScore(dailyKey(g.id, selected));
            return (
              <li key={g.id}>
                <a className={`cal-game${done ? ' done' : ''}`} href={href.daily(g.id, selected === today ? undefined : selected)}>
                  <span className="cal-game-preview" aria-hidden="true">
                    <Preview id={g.id} />
                  </span>
                  <span className="cal-game-title">{g.title}</span>
                  <span className={`daily-state small${done ? ' done' : ''}`}>
                    {done ? `✓ ${best > 0 ? t.dailyDone(best) : t.streakDone}` : `${t.dailyPlay} ›`}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
