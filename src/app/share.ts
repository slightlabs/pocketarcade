import { locale } from './strings';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

/**
 * Link to a game's own page, which has a preview image for chat apps and a Play
 * button. (scripts/build-pages.mjs writes these pages, so they only exist in builds.)
 */
export function gameUrl(gameId: string): string {
  const lang = locale === 'en' ? '' : `${locale}/`;
  return `${location.origin}${import.meta.env.BASE_URL}${lang}games/${encodeURIComponent(gameId)}/`;
}

/** The same page, with its Play button set to a daily puzzle (today's if no day is given). */
export function dailyUrl(gameId: string, day?: string): string {
  return `${gameUrl(gameId)}#daily${day ? `/${day}` : ''}`;
}

/** The same page, with its Play button set to something a player made. */
export const creationUrl = (gameId: string, code: string): string => `${gameUrl(gameId)}#share/${code}`;

/** The same page, with its Play button set to a friend's challenge (see challenge.ts). */
export const challengeUrl = (gameId: string, code: string): string => `${gameUrl(gameId)}#challenge/${code}`;

/**
 * Share via the system share sheet where available (phones), otherwise copy
 * to the clipboard. Never opens browser dialogs.
 */
export async function shareResult(data: { title: string; text: string; url: string }): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function' && (navigator.canShare?.(data) ?? true)) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Fall through to clipboard.
    }
  }
  try {
    await navigator.clipboard.writeText(`${data.text}\n${data.url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
