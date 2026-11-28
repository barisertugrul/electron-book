// Small, pure functions that make security decisions. Because they do not
// depend on Electron, they can be tested with plain Node.js (test/security.test.js).
import path from 'node:path';

// The app's own pages are loaded from this address (see 6.6).
export const APP_SCHEME = 'app';
export const APP_HOST = 'bundle';
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

// Sites we allow to open in the default browser (the allowlist).
export const EXTERNAL_HOSTS = ['www.electronjs.org', 'github.com'];

// Is the address a page of our app?
// Note: For custom schemes URL.origin returns "null", so we compare the
// protocol and the host separately.
export function isAppUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === `${APP_SCHEME}:` && parsed.host === APP_HOST;
  } catch {
    return false; // If it cannot even be parsed as an address, it certainly is not.
  }
}

// Can this address be opened in the user's browser?
// Only https and only sites on the allowlist.
export function isSafeExternalUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && EXTERNAL_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

// Turns an app://bundle/... address into a file path on disk.
// Returns null if the result escapes the rootDir folder (the ../../ trick).
export function resolveAppFile(rootDir, url) {
  const { pathname } = new URL(url);
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  const filePath = path.resolve(rootDir, relative || 'index.html');
  const rootWithSep = path.resolve(rootDir) + path.sep;
  return filePath.startsWith(rootWithSep) ? filePath : null;
}
