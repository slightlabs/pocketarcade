import { useEffect, useState } from 'react';
import { backupName, gamesWithScores, lastBackup, makeBackup, MAX_BACKUP_BYTES, readBackup, restoreBackup, type Backup } from '../storage/backup';
import { askToProtect, isProtected } from '../storage/persist';
import { getPreferences } from '../storage/preferences';
import { writeJSON } from '../storage/safeStorage';
import { usePreferences } from './preferences';
import { t } from './strings';

const dateText = (d: Date) => d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', year: 'numeric' });

/** Settings: save everything to a file, load it again, and ask the browser to keep the data. */
export function BackupPanel({ onRestored }: { onRestored: () => void }) {
  const { update } = usePreferences();
  const [chosen, setChosen] = useState<Backup | null>(null);
  const [message, setMessage] = useState('');
  const [kept, setKept] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void isProtected().then((yes) => live && setKept(yes));
    return () => {
      live = false;
    };
  }, []);

  const save = () => {
    const now = new Date();
    writeJSON('backup:last', now.toISOString());
    const url = URL.createObjectURL(new Blob([makeBackup(now)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = backupName(now);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setMessage(t.backup.saved);
  };

  const choose = async (file: File | undefined) => {
    setChosen(null);
    setMessage('');
    if (!file) return;
    const b = file.size <= MAX_BACKUP_BYTES ? readBackup(await file.text().catch(() => '')) : null;
    if (b) setChosen(b);
    else setMessage(t.backup.invalid);
  };

  const restore = () => {
    if (!chosen) return;
    const ok = restoreBackup(chosen);
    setChosen(null);
    setMessage(ok ? t.backup.restored : t.backup.noRoom);
    if (ok) {
      update(getPreferences());
      onRestored();
    }
  };

  const last = lastBackup();
  return (
    <section className="danger-zone" aria-labelledby="backup-h">
      <h2 id="backup-h">{t.backup.heading}</h2>
      <p className="muted">{t.backup.note}</p>
      {last && <p className="muted small">{t.backup.last(dateText(last))}</p>}
      {chosen ? (
        <>
          <p>{t.backup.confirm(dateText(chosen.saved), chosen.scores, gamesWithScores())}</p>
          <div className="row">
            <button type="button" className="btn btn-danger" onClick={restore}>
              {t.backup.restoreYes}
            </button>
            <button type="button" className="btn btn-ghost" ref={(el) => el?.focus()} onClick={() => setChosen(null)}>
              {t.set.cancel}
            </button>
          </div>
        </>
      ) : (
        <div className="row">
          <button type="button" className="btn btn-accent" onClick={save}>
            {t.backup.save}
          </button>
          <label className="btn btn-ghost file-btn">
            {t.backup.restore}
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                void choose(e.target.files?.[0]);
                e.target.value = ''; // so the same file can be chosen again
              }}
            />
          </label>
        </div>
      )}
      <p role="status">{message}</p>
      {kept === true && <p className="muted small">✓ {t.backup.kept}</p>}
      {kept === false && (
        <p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              void askToProtect().then((yes) => {
                setKept(yes);
                if (!yes) setMessage(t.backup.keepRefused);
              })
            }
          >
            {t.backup.keep}
          </button>
        </p>
      )}
    </section>
  );
}
