import { useSyncExternalStore, type ReactNode } from 'react';
import { svg } from '../registry/draw';

let drawings: Record<string, ReactNode> = {};
let request: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** Fetch the drawings once; try again on the next page if it failed (offline before they were cached). */
function load(): void {
  request ??= import('../registry/previews.pack').then(
    (m) => {
      drawings = m.previews;
      listeners.forEach((l) => l());
    },
    () => {
      request = null;
    },
  );
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  load();
  return () => void listeners.delete(l);
};

const blank = svg(null);

/** A game's preview drawing, or an empty one of the same size while the drawings load. */
export function Preview({ id }: { id: string }) {
  const all = useSyncExternalStore(subscribe, () => drawings);
  return all[id] ?? blank;
}
