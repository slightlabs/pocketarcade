export const APP_VERSION: string = __APP_VERSION__;

/** Repository URL, injected at build time by CI (VITE_REPO_URL). */
export const REPO_URL: string = (import.meta.env.VITE_REPO_URL ?? '').replace(/\/$/, '');

export const links = REPO_URL
  ? {
      source: REPO_URL,
      docs: `${REPO_URL}/tree/main/docs`,
      releases: `${REPO_URL}/releases`,
    }
  : null;

/** Where feedback goes. Falls back to the official repository so local builds have working links too. */
export const FEEDBACK_REPO = REPO_URL || 'https://github.com/slightlabs/pocketarcade';

/** Public feedback address (VITE_FEEDBACK_EMAIL). The email option is hidden while it is empty. */
export const FEEDBACK_EMAIL: string = (import.meta.env.VITE_FEEDBACK_EMAIL ?? '').trim();

/** Ways to support the project. Static so they show even in local builds without VITE_REPO_URL. */
export const sponsorLinks = {
  github: 'https://github.com/sponsors/sujithsuranga',
  coffee: 'https://buymeacoffee.com/sujithsuranga',
} as const;
