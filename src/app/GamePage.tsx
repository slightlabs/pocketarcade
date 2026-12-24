import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { Direction, Game, GameSettings, InputAction } from '../games/shared/contract';
import { setGameSpeed } from '../games/shared/loop';
import { bindPointer, keyToAction } from '../games/shared/input';
import { haptic } from '../games/shared/sound';
import { dailyKey, games, getGame, localized, runKey, scoreKey, speedFor, variantFor, variantLabel, type GameMeta } from '../registry';
import { moreLike } from '../registry/suggest';
import { getRecentGames, markPlayed } from '../storage/recent';
import { getBestScore, submitScore } from '../storage/scores';
import { addRun, getHistory } from '../storage/progress';
import { chooseStage, getStages, openStages, reachStage } from '../storage/stages';
import { ProgressPanel } from './ProgressPanel';
import { protectQuietly } from '../storage/persist';
import { dayKey, recordDay } from '../storage/streaks';
import { markDailyDone } from '../storage/daily';
import { dailyLabel, FIRST_DAY, parseDay } from '../games/shared/daily';
import { canChallenge, decodeChallenge, encodeChallenge, newSeed, type Challenge } from './challenge';
import { challengeUrl, creationUrl, dailyUrl, gameUrl, shareResult, type ShareOutcome } from './share';
import { FavouriteButton } from './FavouriteButton';
import { useFullscreen, useWakeLock } from './device';
import { usePadCount, usePadGame } from './gamepad';
import { StorageNotice } from './StorageNotice';
import { usePreferences } from './preferences';
import { href } from './router';
import { locale, t } from './strings';

type Status = 'loading' | 'error' | 'ready' | 'running' | 'paused' | 'over';

export function GamePage({ gameId, daily = false, day, shared, challenge }: { gameId: string; daily?: boolean; day?: string; shared?: string; challenge?: string }) {
  const meta = getGame(gameId);
  if (!meta || (daily && !meta.daily)) {
    return (
      <main id="main" className="page">
        <h1>{t.notFound}</h1>
        <a className="btn btn-accent" href={href.home()}>
          {t.backToHome}
        </a>
      </main>
    );
  }
  // The day is fixed when the page opens, so a puzzle doesn't change at midnight mid-game.
  // Past days come from the calendar; anything invalid or in the future means today.
  const today = dayKey(new Date());
  const chosen = day && parseDay(day) && day >= FIRST_DAY && day <= today ? day : today;
  return <GameHost meta={meta} day={daily ? chosen : null} shared={meta.shares ? shared : undefined} code={challenge} />;
}

const isInteractive = (el: EventTarget | null) =>
  el instanceof HTMLElement && !!el.closest('button, a, input, select, textarea');

function GameHost({ meta, day, shared, code }: { meta: GameMeta; day: string | null; shared?: string; code?: string }) {
  /** A friend's challenge from the link. A damaged link opens the game as usual. */
  const [rival] = useState<Challenge | null>(() => (code ? decodeChallenge(code, meta) : null));
  /** What the current game was built from, for sending it on as a challenge. */
  const seedRef = useRef(rival?.seed ?? 0);
  const [sent, setSent] = useState<{ text: string; url: string } | null>(null);
  const { prefs, reducedMotion, update } = usePreferences();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const playRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  /** Creates a new instance of the loaded game. */
  const mountRef = useRef<(() => void) | null>(null);
  const statusRef = useRef<Status>('loading');
  const settingsRef = useRef<GameSettings>({ sound: prefs.sound, reducedMotion, vibration: prefs.vibration });

  const [status, setStatusState] = useState<Status>('loading');
  const [score, setScore] = useState(0);
  // The daily puzzle is always played at the default level.
  const [variant, setVariant] = useState(() => (rival ? rival.variant : day ? (meta.variants?.default ?? '') : variantFor(meta, prefs.variants)));
  const variantRef = useRef(variant);
  const speed = day || rival ? 1 : speedFor(meta, prefs.speed);
  /** Where best scores go: per level normally, per day for the daily puzzle. */
  const bestKey = useCallback((v: string) => (day ? dailyKey(meta.id, day) : runKey(meta, v, speed)), [day, meta, speed]);
  const [best, setBest] = useState(() => getBestScore(bestKey(variant)));
  const [hudStatus, setHudStatus] = useState('');
  const [newBest, setNewBest] = useState(false);
  /** Progress history goes per level, and the daily puzzle keeps its own series. */
  const progressKey = useCallback((v: string) => (day ? `${meta.id}:daily` : runKey(meta, v, speed)), [day, meta, speed]);
  /**
   * Where the next game starts, for games with stages. `pick` 0 means the
   * unfinished game the module restored by itself (on stage `resumed`), until it starts.
   * `stale`: the choice changed since the game was last reset.
   */
  const stageCount = day ? 0 : (meta.stages ?? 0);
  const loadStages = (v: string) => {
    const s = getStages(scoreKey(meta, v), stageCount);
    return { open: openStages(s), pick: s.at, resumed: 0, stale: false };
  };
  const [stages, setStagesState] = useState(() => loadStages(variant));
  const stagesRef = useRef(stages);
  const setStages = useCallback((s: typeof stages) => {
    stagesRef.current = s;
    setStagesState(s);
  }, []);
  const pendingProgress = useRef<{ stats: Record<string, number>; lines: string[] } | null>(null);
  const [progress, setProgress] = useState<{ lines: string[]; scores: number[] } | null>(null);
  const [shareText, setShareText] = useState<string | null>(null);
  const [shareOutcome, setShareOutcome] = useState<ShareOutcome | null>(null);
  const [streakDays, setStreakDays] = useState(0);
  const fullscreen = useFullscreen();
  useWakeLock(status === 'running');

  const setStatus = useCallback((s: Status) => {
    statusRef.current = s;
    setStatusState(s);
  }, []);

  // Keep the live settings object in sync so games read current values.
  useEffect(() => {
    settingsRef.current.sound = prefs.sound;
    settingsRef.current.vibration = prefs.vibration;
    settingsRef.current.reducedMotion = reducedMotion;
  }, [prefs.sound, prefs.vibration, reducedMotion]);

  // ---- Lifecycle actions -------------------------------------------------
  const start = useCallback(() => {
    if (statusRef.current !== 'ready') return;
    const st = stagesRef.current;
    // Only now, so that looking through the choices never drops an unfinished game.
    if (stageCount) {
      // Restarting a continued game goes back to the start of its stage, if that was saved.
      const pick = st.pick || (st.open.includes(st.resumed) ? st.resumed : 1);
      setStages({ ...st, pick, resumed: 0, stale: false });
      chooseStage(scoreKey(meta, variantRef.current), stageCount, pick);
      if (st.stale) gameRef.current?.reset();
    }
    gameRef.current?.start();
    setStatus('running');
  }, [meta, setStages, setStatus, stageCount]);

  const pause = useCallback(() => {
    if (statusRef.current !== 'running') return;
    gameRef.current?.pause();
    setStatus('paused');
  }, [setStatus]);

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    gameRef.current?.resume();
    setStatus('running');
    canvasRef.current?.focus({ preventScroll: true });
  }, [setStatus]);

  const restart = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    if (stageCount) chooseStage(scoreKey(meta, variantRef.current), stageCount, stagesRef.current.pick);
    g.reset();
    setNewBest(false);
    setProgress(null);
    pendingProgress.current = null;
    setShareText(null);
    setShareOutcome(null);
    setSent(null);
    g.start();
    setStatus('running');
    canvasRef.current?.focus({ preventScroll: true });
  }, [meta, setStatus, stageCount]);

  /** Pick a difficulty / board size. Applies now on the start screen, else on the next game. */
  const chooseVariant = (id: string) => {
    if (id === variantRef.current) return;
    // A new instance, as if the player had left and come back: the old one saves its unfinished
    // game under its own option first, and the new one picks up whatever was saved for this one.
    const remount = statusRef.current === 'ready';
    if (remount) gameRef.current?.dispose();
    variantRef.current = id;
    setVariant(id);
    setBest(getBestScore(bestKey(id)));
    update({ variants: { ...prefs.variants, [meta.id]: id } });
    setStages(loadStages(id));
    if (remount) mountRef.current?.();
  };

  const toggleSound = useCallback(() => update({ sound: !prefs.sound }), [update, prefs.sound]);

  // ---- Canvas sizing: fit the stage while preserving aspect ratio --------
  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    if (!canvas || !wrap || !stage) return;
    const { width: sw, height: sh } = stage.getBoundingClientRect();
    if (sw <= 0 || sh <= 0) return;
    const scale = Math.min(sw / meta.width, sh / meta.height);
    const cssW = Math.floor(meta.width * scale);
    const cssH = Math.floor(meta.height * scale);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    wrap.style.width = `${cssW}px`;
    wrap.style.height = `${cssH}px`;
    // Overlay text scales down on small boards.
    wrap.classList.toggle('small', cssH < 360 || cssW < 300);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    gameRef.current?.resize();
  }, [meta]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => sizeCanvas());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [sizeCanvas]);

  // ---- Load and mount the game ------------------------------------------
  useEffect(() => {
    let disposed = false;
    const canvas = canvasRef.current!;
    setStatus('loading');
    setGameSpeed(speed);
    markPlayed(meta.id);

    meta
      .load()
      .then((mod) => {
        if (disposed) return;
        sizeCanvas();
        const mount = () => {
          gameRef.current = mod.default({
            canvas,
            settings: settingsRef.current,
            variant: () => variantRef.current,
            locale: () => locale,
            stage: () => {
              const n = stagesRef.current.pick || 1;
              return { n, data: stageCount ? (getStages(scoreKey(meta, variantRef.current), stageCount).open[n] ?? null) : null };
            },
            onStage(n, data) {
              if (!stageCount) return;
              const s = reachStage(scoreKey(meta, variantRef.current), stageCount, n, data);
              setStages({ open: openStages(s), pick: s.at, resumed: 0, stale: false });
            },
            onContinue(n) {
              if (stageCount) setStages({ ...stagesRef.current, pick: 0, resumed: n, stale: false });
            },
            onScore: setScore,
            onStatus: setHudStatus,
            onShareText: setShareText,
            daily: day ?? undefined,
            seed: () => (seedRef.current = rival?.seed ?? newSeed()),
            shared,
            shareCreation: meta.shares
              ? (text, code) => shareResult({ title: `${localized(meta, locale).title} · PocketArcade`, text, url: creationUrl(meta.id, code) })
              : undefined,
            history: () => getHistory(progressKey(variantRef.current)),
            onProgress(stats, lines) {
              pendingProgress.current = { stats, lines: lines.slice(0, 2) };
            },
            onGameOver(finalScore) {
              const pending = pendingProgress.current;
              pendingProgress.current = null;
              // The same puzzles again prove little, so a challenge leaves records and progress alone.
              if (pending && !rival) {
                const runs = addRun(progressKey(variantRef.current), { day: dayKey(new Date()), score: finalScore, stats: pending.stats });
                setProgress({ lines: pending.lines, scores: runs.map((r) => r.score) });
              } else setProgress(null);
              recordDay('play');
              protectQuietly();
              // Games that are always the day's puzzle (Prism) count from their normal page too.
              const playedDay = day ?? (meta.daily && !meta.variants ? dayKey(new Date()) : null);
              if (playedDay) markDailyDone(playedDay, meta.id);
              if (playedDay === dayKey(new Date())) {
                recordDay('daily');
                recordDay(`daily:${meta.id}`);
              }
              setStreakDays(recordDay(`game:${meta.id}`).count);
              setScore(finalScore);
              const key = bestKey(variantRef.current);
              const isBest = !rival && finalScore > 0 && submitScore(key, finalScore);
              setNewBest(isBest);
              setBest(getBestScore(key));
              haptic(settingsRef.current.vibration, isBest || (rival && finalScore > rival.score) ? [30, 60, 30, 60, 60] : [40, 60, 40]);
              setStatus('over');
            },
          });
        };
        mountRef.current = mount;
        mount();
        setStatus('ready');
      })
      .catch(() => !disposed && setStatus('error'));

    return () => {
      disposed = true;
      setGameSpeed(1);
      gameRef.current?.dispose();
      gameRef.current = null;
      mountRef.current = null;
    };
  }, [meta, day, shared, rival, bestKey, progressKey, setStages, setStatus, sizeCanvas, speed, stageCount]);

  // ---- Input -------------------------------------------------------------
  const send = useCallback((a: InputAction) => {
    if (statusRef.current === 'running') gameRef.current?.handleInput(a);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const s = statusRef.current;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      // Word games take typed letters (and Enter) while running; Esc still pauses.
      if (meta.input.letters && s === 'running' && !isInteractive(e.target)) {
        if (/^[a-z]$/.test(key)) {
          e.preventDefault();
          if (!e.repeat) send({ type: 'letter', letter: key.toUpperCase() });
          return;
        }
        if (key === 'Enter') {
          e.preventDefault();
          if (!e.repeat) send({ type: 'primary' });
          return;
        }
      }
      if (key === 'p' || key === 'Escape') {
        if (s === 'running') {
          e.preventDefault();
          pause();
        } else if (s === 'paused' && key === 'p') {
          e.preventDefault();
          resume();
        }
        return;
      }
      if (key === 'm' && !e.repeat) {
        e.preventDefault();
        toggleSound();
        return;
      }
      if (key === 'f' && !e.repeat && fullscreen.supported) {
        e.preventDefault();
        fullscreen.toggle();
        return;
      }
      if (key === 'r' && !e.repeat && (s === 'paused' || s === 'over')) {
        e.preventDefault();
        restart();
        return;
      }
      const action = keyToAction(e.key, true);
      if (!action) return;
      if (action.type === 'primary') {
        // Let Space activate focused buttons normally.
        if (isInteractive(e.target)) return;
        e.preventDefault();
        if (s === 'ready') start();
        else if (!e.repeat) send(action);
        return;
      }
      if (s === 'running') {
        e.preventDefault(); // stop arrow keys from scrolling the page
        if (!e.repeat) send(action);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const action = keyToAction(e.key, false);
      // Releases always reach the game so nothing stays "held" after a pause.
      if (action) gameRef.current?.handleInput(action);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [pause, resume, restart, start, send, toggleSound, fullscreen, meta]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const surface = playRef.current ?? canvas;
    return bindPointer(
      canvas,
      {
        logicalWidth: meta.width,
        logicalHeight: meta.height,
        swipe: !!meta.input.swipe,
        track: !!meta.input.track,
        tapOnDown: !!meta.input.tapOnDown,
        precise: !!meta.input.precise,
        tap: !meta.input.noTap,
        multitouch: !!meta.input.multitouch,
      },
      (a) => {
        if (a.type === 'primary' && statusRef.current === 'ready') start();
        else send(a);
      },
      surface,
    );
  }, [meta, send, start]);

  // A game controller plays through the same actions (see gamepad.ts).
  const padCount = usePadCount();
  usePadGame({
    running: () => statusRef.current === 'running',
    toggle() {
      const s = statusRef.current;
      if (s === 'running') pause();
      else if (s === 'paused') resume();
      else if (s === 'ready') start();
      else if (s === 'over') restart();
    },
    back() {
      if (statusRef.current !== 'paused') return false;
      resume();
      return true;
    },
    input(a) {
      const release = a.type === 'primaryUp' || (a.type === 'direction' && !a.pressed);
      if (release) gameRef.current?.handleInput(a);
      else send(a);
    },
    twoButtons: !!meta.input.pad?.action2,
    canvas: () => canvasRef.current,
  });

  // ---- Auto-pause on interruption ---------------------------------------
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') pause();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('blur', pause);
    window.addEventListener('pagehide', pause);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('blur', pause);
      window.removeEventListener('pagehide', pause);
    };
  }, [pause]);

  const dpad = (dir: Direction, label: string, glyph: string) => (
    <button
      type="button"
      className={`dpad-btn dpad-${dir}`}
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        send({ type: 'direction', dir, pressed: true });
      }}
      onClick={(e) => {
        // Keyboard activation of the on-screen button (pointer already handled).
        if (e.detail === 0) send({ type: 'direction', dir, pressed: true });
      }}
    >
      <span aria-hidden="true">{glyph}</span>
    </button>
  );

  const isToday = day === dayKey(new Date());
  const dayName = day ? dailyLabel(parseDay(day) ?? new Date()) : '';
  /** The game's entry with its text in the player's language. */
  const text = localized(meta, locale);
  const vLabel = variantLabel(text, variant);
  const level = day
    ? (isToday ? t.today : dayName)
    : [vLabel && (t.difficulty[variant] ?? vLabel), speed < 1 && t.speed(speed * 100)].filter(Boolean).join(' · ');
  /** A button you hold: sends the press on touch-down and the release on lift. */
  const holdProps = (press: InputAction, release: InputAction) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.currentTarget.classList.add('held');
      send(press);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.currentTarget.classList.remove('held');
      gameRef.current?.handleInput(release);
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.currentTarget.classList.remove('held');
      gameRef.current?.handleInput(release);
    },
    onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
  });
  const padOn = !!meta.input.pad && prefs.showDpad;

  const baseShare = day
    ? (shareText ?? t.shareDaily(score, text.title, day))
    : (shareText ?? t.shareDefault(score, level ? `${text.title} (${level})` : text.title));
  const alike = status === 'over' ? moreLike(games, meta, getRecentGames()).map((g) => localized(g, locale)) : [];
  const picker = rival ? (
    <p className="daily-note">
      <span className="eyebrow">{t.challenge.heading}</span> {t.challenge.note(rival.score)}
    </p>
  ) : day ? (
    <p className="daily-note">
      <span className="eyebrow">{t.dailyPuzzle}</span> {isToday ? t.dailyNote : t.pastDailyNote(dayName)}
    </p>
  ) : text.variants && (
    <fieldset className="variant-picker">
      <legend className="sr-only">{meta.variants?.label === 'Difficulty' ? t.difficulty.label : text.variants.label}</legend>
      <div className="segmented">
        {text.variants.choices.map((c) => (
          <label key={c.id} className={c.id === variant ? 'on' : undefined}>
            <input
              type="radio"
              name={`variant-${meta.id}`}
              value={c.id}
              checked={c.id === variant}
              onChange={() => chooseVariant(c.id)}
            />
            {t.difficulty[c.id] ?? c.label}
          </label>
        ))}
      </div>
      <p className="small muted overlay-extra variant-hint">
        {text.variants.choices.find((c) => c.id === variant)?.hint}
      </p>
    </fieldset>
  );
  const stagePicker = stages.open.length > 1 && (
    <label className="stage-picker">
      {t.stageFrom}
      <select
        value={stages.pick}
        onChange={(e) => {
          const pick = Number(e.target.value);
          setStages({ ...stages, pick, stale: pick !== 0 });
        }}
      >
        {stages.resumed > 0 && <option value={0}>{t.stageContinue}</option>}
        {stages.open.map((n) => (
          <option key={n} value={n}>
            {t.stage(n)}
          </option>
        ))}
      </select>
    </label>
  );
  const fullShareText = streakDays >= 2 ? `${baseShare}\n${t.streak(streakDays)}` : baseShare;
  const shareUrl = day ? dailyUrl(meta.id, day) : gameUrl(meta.id);
  const sendLink = async (data: { text: string; url: string }) => {
    setSent(data);
    setShareOutcome(await shareResult({ title: `${text.title} · PocketArcade`, ...data }));
  };
  const share = () => sendLink({ text: fullShareText, url: shareUrl });
  const challengeOn = !!meta.challenge && !day && canChallenge(score);
  const challengeFriend = () =>
    sendLink({
      text: t.challenge.share(score, level ? `${text.title} (${level})` : text.title),
      url: challengeUrl(meta.id, encodeChallenge({ seed: seedRef.current, variant, score })),
    });

  // Paddle and steering games hide the cursor; games you click on (noTap/precise) keep it.
  const hideCursor = status === 'running' && !!meta.input.track && !meta.input.precise && !meta.input.noTap;

  return (
    <main id="main" className="game-page">
      <div className="hud" role="group" aria-label={`${text.title} controls`}>
        {/* The name matches the visible word, so voice control ("tap Home") works. */}
        <a className="btn btn-ghost" href={href.home()} aria-label={t.home}>
          <span aria-hidden="true">←</span> <span className="hide-narrow">{t.home}</span>
        </a>
        <h1 className="hud-title">{text.title}</h1>
        <div className="hud-scores" aria-live="polite">
          <span>
            {t.score} <strong>{score}</strong>
          </span>
          <span className="muted">
            {rival ? t.challenge.toBeat : level ? `${t.best} (${level})` : t.best} <strong>{rival ? rival.score : Math.max(best, score)}</strong>
          </span>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn btn-ghost icon-btn"
            onClick={toggleSound}
            aria-pressed={prefs.sound}
            aria-label={prefs.sound ? t.soundOn : t.soundOff}
            title={`${prefs.sound ? t.soundOn : t.soundOff} (M)`}
          >
            <span aria-hidden="true">{prefs.sound ? '🔊' : '🔇'}</span>
          </button>
          {fullscreen.supported && (
            <button
              type="button"
              className="btn btn-ghost icon-btn"
              onClick={fullscreen.toggle}
              aria-pressed={fullscreen.active}
              aria-label={fullscreen.active ? t.exitFullscreen : t.fullscreen}
              title={`${fullscreen.active ? t.exitFullscreen : t.fullscreen} (F)`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4">
                {fullscreen.active ? (
                  <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
                ) : (
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                )}
              </svg>
            </button>
          )}
          {status === 'paused' ? (
            <button type="button" className="btn btn-ghost icon-btn" onClick={resume} aria-label={t.resume} title={`${t.resume} (P)`}>
              <span aria-hidden="true">▶</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost icon-btn"
              onClick={pause}
              aria-label={t.pause}
              title={`${t.pause} (P)`}
              disabled={status !== 'running'}
            >
              <span aria-hidden="true">❚❚</span>
            </button>
          )}
        </div>
      </div>
      {hudStatus && <p className="hud-status">{hudStatus}</p>}

      <div
        className={`play-area${meta.input.dpad && prefs.showDpad ? ' has-dpad' : ''}${padOn ? ' has-pad' : ''}`}
        ref={playRef}
      >
        <div className="stage" ref={stageRef}>
          <div className={`canvas-wrap${hideCursor ? ' hide-cursor' : ''}`} ref={wrapRef}>
            <canvas
              ref={canvasRef}
              className="game-canvas"
              tabIndex={0}
              aria-label={`${text.title} game area. ${text.controls.keyboard}.`}
            />

            {status !== 'running' && (
              <div className="overlay" role="dialog" aria-modal="false" aria-labelledby="overlay-title">
                {status === 'loading' && <p id="overlay-title">{t.loading}</p>}
                {status === 'error' && (
                  <>
                    <p id="overlay-title">{t.loadError}</p>
                    <a className="btn btn-accent" href={href.home()}>
                      {t.backToHome}
                    </a>
                    <a className="small" href={href.feedback(meta.id)} target="_blank" rel="noopener">
                      {t.feedback.fromGame}
                    </a>
                  </>
                )}
                {status === 'ready' && (
                  <>
                    <div className="title-row">
                      <h2 id="overlay-title">{text.title}</h2>
                      <FavouriteButton gameId={meta.id} title={text.title} />
                    </div>
                    <p className="muted overlay-extra">{text.description}</p>
                    {picker}
                    {stagePicker}
                    {speed < 1 && (
                      <p className="small">
                        {t.slowNote(speed * 100)} <a href={href.settings()}>{t.settings}</a>
                      </p>
                    )}
                    <button type="button" className="btn btn-accent btn-lg" onClick={start} autoFocus>
                      {t.start}
                    </button>
                    {padCount > 0 && <p className="small pad-hint">🎮 {t.padHint}</p>}
                    <p className="small muted overlay-extra">
                      <span className="touch-only">{text.controls.touch}</span>
                      <span className="pointer-only">
                        {text.controls.keyboard}
                        <br />
                        {meta.input.letters ? t.shortcutsHintLetters : t.shortcutsHint}
                      </span>
                    </p>
                  </>
                )}
                {status === 'paused' && (
                  <>
                    <h2 id="overlay-title">{t.paused}</h2>
                    <button type="button" className="btn btn-accent btn-lg" onClick={resume} autoFocus>
                      {t.resume}
                    </button>
                    {stagePicker}
                    <div className="row">
                      <button type="button" className="btn btn-ghost" onClick={restart}>
                        {t.restart}
                      </button>
                      <a className="btn btn-ghost" href={href.home()}>
                        {t.backToHome}
                      </a>
                    </div>
                    {/* A new tab, so the paused game isn't lost. */}
                    <a className="small" href={href.feedback(meta.id)} target="_blank" rel="noopener">
                      {t.feedback.fromGame}
                    </a>
                  </>
                )}
                {status === 'over' && (
                  <>
                    <h2 id="overlay-title">{t.gameOver}</h2>
                    <p className="final-score">
                      {score} <span className="muted small">{text.scoreLabel}</span>
                    </p>
                    {rival ? (
                      <p className={score > rival.score ? 'new-best' : 'muted'}>
                        {score > rival.score ? t.challenge.won(score, rival.score) : score === rival.score ? t.challenge.tie : t.challenge.lost(score, rival.score)}
                      </p>
                    ) : newBest ? (
                      <p className="new-best">★ {t.newBest}</p>
                    ) : (
                      <p className="muted">
                        {t.best}: {best}
                      </p>
                    )}
                    <div className="row">
                      <button type="button" className="btn btn-accent btn-lg" onClick={restart} autoFocus>
                        {t.playAgain}
                      </button>
                      {challengeOn && (
                        <button type="button" className="btn btn-ghost btn-lg" onClick={() => void challengeFriend()}>
                          <span aria-hidden="true">🏁</span> {t.challenge.send}
                        </button>
                      )}
                      {rival && (
                        <a className="btn btn-ghost btn-lg" href={href.play(meta.id)}>
                          {t.challenge.fresh}
                        </a>
                      )}
                      <button type="button" className="btn btn-ghost btn-lg" onClick={() => void share()}>
                        <span aria-hidden="true">↗</span> {t.share}
                      </button>
                      <a className="btn btn-ghost btn-lg" href={href.home()}>
                        {t.home}
                      </a>
                      <FavouriteButton gameId={meta.id} title={text.title} />
                      {stagePicker}
                    </div>
                    {progress && <ProgressPanel lines={progress.lines} scores={progress.scores} />}
                    {picker && <div className="overlay-extra">{picker}</div>}
                    <section className="more-like" aria-labelledby="more-h">
                      <h3 id="more-h">{t.moreLike}</h3>
                      <ul className="recent-list">
                        {alike.map((g) => (
                          <li key={g.id}>
                            <a className="chip" href={href.play(g.id)}>
                              {g.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </section>
                    {shareOutcome === 'copied' && (
                      <p className="small" role="status">
                        {t.copied}
                      </p>
                    )}
                    {shareOutcome === 'failed' && (
                      <>
                        <p className="small" role="status">
                          {t.shareFailed}
                        </p>
                        <textarea
                          className="share-fallback"
                          readOnly
                          rows={3}
                          value={sent ? `${sent.text}\n${sent.url}` : ''}
                          onFocus={(e) => e.currentTarget.select()}
                        />
                      </>
                    )}
                  </>
                )}
                {(status === 'ready' || status === 'paused' || status === 'over') && <StorageNotice />}
              </div>
            )}
          </div>
        </div>

        {padOn && (
          <>
            {meta.input.pad?.move && (
            <div className="pad pad-move" role="group" aria-label={t.pad.move}>
              <button
                type="button"
                className="pad-btn"
                aria-label={t.pad.left}
                {...holdProps({ type: 'direction', dir: 'left', pressed: true }, { type: 'direction', dir: 'left', pressed: false })}
              >
                <span aria-hidden="true">◀</span>
              </button>
              <button
                type="button"
                className="pad-btn"
                aria-label={t.pad.right}
                {...holdProps({ type: 'direction', dir: 'right', pressed: true }, { type: 'direction', dir: 'right', pressed: false })}
              >
                <span aria-hidden="true">▶</span>
              </button>
            </div>
            )}
            {text.input.pad?.action && (
              <div className="pad pad-jump" role="group" aria-label={text.input.pad.action}>
                {text.input.pad.action2 && (
                  <button
                    type="button"
                    className="pad-btn pad-btn-jump pad-btn-alt"
                    {...holdProps({ type: 'direction', dir: 'down', pressed: true }, { type: 'direction', dir: 'down', pressed: false })}
                  >
                    {text.input.pad.action2}
                  </button>
                )}
                <button
                  type="button"
                  className="pad-btn pad-btn-jump"
                  {...holdProps({ type: 'direction', dir: 'up', pressed: true }, { type: 'direction', dir: 'up', pressed: false })}
                >
                  {text.input.pad.action}
                </button>
              </div>
            )}
          </>
        )}

        {meta.input.dpad && prefs.showDpad && (
          <div className="dpad" aria-label={t.pad.directions} role="group">
            {dpad('up', t.pad.up, '▲')}
            {dpad('left', t.pad.left, '◀')}
            {dpad('right', t.pad.right, '▶')}
            {dpad('down', t.pad.down, '▼')}
          </div>
        )}
      </div>

      {prefs.showControlsHelp && (
        <p className="controls-help small muted">
          <span className="touch-only">{text.controls.touch}</span>
          <span className="pointer-only">
            {text.controls.keyboard} · {meta.input.letters ? t.shortcutsHintLetters : t.shortcutsHint}
          </span>
        </p>
      )}
    </main>
  );
}
