import { readJSON, writeJSON } from './safeStorage';

export const GAME_SPEEDS = [1, 0.75, 0.5] as const;
export type GameSpeed = (typeof GAME_SPEEDS)[number];

export interface Preferences {
  sound: boolean;
  /** 'system' follows the OS prefers-reduced-motion setting. */
  motion: 'system' | 'reduced' | 'full';
  showControlsHelp: boolean;
  /** Short vibrations on key moments (phones that support it). */
  vibration: boolean;
  /** On-screen arrow pad for direction games on touch screens. */
  showDpad: boolean;
  /** How fast real-time games run. Slower speeds keep their own best scores. */
  speed: GameSpeed;
  /** Interface language code, or 'auto' to follow the device. */
  language: string;
  /** Chosen difficulty / board size per game id. */
  variants: Record<string, string>;
}

export const DEFAULT_PREFERENCES: Preferences = {
  sound: true,
  motion: 'system',
  showControlsHelp: true,
  vibration: true,
  showDpad: true,
  speed: 1,
  language: 'auto',
  variants: {},
};

const KEY = 'preferences';

export function getPreferences(): Preferences {
  const stored = readJSON<Partial<Preferences>>(KEY, {});
  const merged = { ...DEFAULT_PREFERENCES, ...(stored && typeof stored === 'object' ? stored : {}) };
  if (!merged.variants || typeof merged.variants !== 'object') merged.variants = {};
  if (typeof merged.language !== 'string') merged.language = 'auto';
  if (!GAME_SPEEDS.includes(merged.speed)) merged.speed = 1;
  return merged;
}

export function savePreferences(prefs: Preferences): void {
  writeJSON(KEY, prefs);
}
