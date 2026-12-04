export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Link that opens a specific game, based on wherever the app is hosted. */
export function gameUrl(gameId: string): string {
  return `${location.origin}${location.pathname}#/play/${encodeURIComponent(gameId)}`;
}

/** Link to today's daily puzzle for a game. */
export function dailyUrl(gameId: string, day?: string): string {
  return `${location.origin}${location.pathname}#/daily/${encodeURIComponent(gameId)}${day ? `/${day}` : ''}`;
}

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
