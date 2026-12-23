import { useSyncExternalStore } from 'react';
import { onStorageState, storageState } from '../storage/safeStorage';
import { t } from './strings';

/** A warning while scores and progress can't be saved; nothing otherwise. */
export function StorageNotice() {
  const state = useSyncExternalStore(onStorageState, storageState);
  if (state === 'ok') return null;
  return (
    <p className="notice" role="status">
      {state === 'full' ? t.storageFull : t.storageUnavailable}
    </p>
  );
}
