/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** e.g. https://github.com/owner/pocketarcade — set by CI. */
  readonly VITE_REPO_URL?: string;
  /** Public address for feedback by email; unset hides that option. */
  readonly VITE_FEEDBACK_EMAIL?: string;
}
