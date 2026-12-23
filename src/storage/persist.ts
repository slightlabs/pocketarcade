/**
 * Browsers may delete a site's data when the device runs low on space, unless
 * the site asked for it to be kept. None of these throw.
 */
export async function isProtected(): Promise<boolean | null> {
  try {
    return navigator.storage?.persisted ? await navigator.storage.persisted() : null;
  } catch {
    return null;
  }
}

/** Ask the browser to keep the data. True if it agreed. */
export async function askToProtect(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

let asked = false;

/** The same, once a game has been finished, but only where it can't interrupt with a question (Firefox asks). */
export function protectQuietly(): void {
  if (asked || /firefox/i.test(navigator.userAgent)) return;
  asked = true;
  void isProtected().then((yes) => (yes === false ? askToProtect() : undefined));
}
