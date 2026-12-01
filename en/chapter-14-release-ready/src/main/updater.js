// updater.js — Automatic updates (Chapter 14.8).
//
// Electron's autoUpdater module uses Squirrel on Windows and Squirrel.Mac
// on macOS. All we tell it is where to ask for new versions.
// update.electronjs.org is a free service from the Electron team for
// open-source apps on GitHub: it looks at the published releases in the
// repository and, if there is a version newer than ours, returns its address.
// There is no autoUpdater on Linux; .deb users install the new package.

import { app, autoUpdater } from 'electron';

import { GITHUB_REPO } from '../shared/release.js';

const FIRST_CHECK = 10 * 1000; // 10 seconds after start-up
const CHECK_EVERY = 4 * 60 * 60 * 1000; // Then every 4 hours

// States (state):
//   unsupported — during development or on Linux
//   idle        — not checked yet
//   checking    — asking
//   none        — we have the latest version
//   downloading — a new version is downloading
//   ready       — downloaded; installed on restart
//   error       — could not check (no internet, for example)
export class Updater {
  #status = { state: 'idle' };
  #onChange;

  // onChange(status): called whenever the state changes (to tell the windows)
  constructor(onChange) {
    this.#onChange = onChange;
  }

  get status() {
    return this.#status;
  }

  #set(status) {
    this.#status = status;
    this.#onChange(status);
  }

  start() {
    const supported = process.platform === 'win32' || process.platform === 'darwin';
    // An unpackaged app (npm start) has no installation to update.
    if (!app.isPackaged || !supported) {
      this.#status = { state: 'unsupported' };
      return;
    }

    const { owner, name } = GITHUB_REPO;
    const feed = `https://update.electronjs.org/${owner}/${name}/${process.platform}-${process.arch}/${app.getVersion()}`;
    autoUpdater.setFeedURL({ url: feed });

    autoUpdater.on('checking-for-update', () => this.#set({ state: 'checking' }));
    autoUpdater.on('update-available', () => this.#set({ state: 'downloading' }));
    autoUpdater.on('update-not-available', () => this.#set({ state: 'none', checkedAt: Date.now() }));
    autoUpdater.on('update-downloaded', (event, releaseNotes, releaseName) => {
      console.info('New version downloaded:', releaseName);
      this.#set({ state: 'ready', version: releaseName });
    });
    autoUpdater.on('error', (error) => {
      console.warn('Could not check for updates:', error.message);
      this.#set({ state: 'error', message: error.message });
    });

    // On Windows, right after installation Squirrel keeps its files locked
    // for a while; we skip the check on that first start.
    if (!process.argv.includes('--squirrel-firstrun')) setTimeout(() => this.check(), FIRST_CHECK);
    setInterval(() => this.check(), CHECK_EVERY);
  }

  // The "Check for updates" button on the Settings page calls this too.
  check() {
    const busy = ['unsupported', 'checking', 'downloading', 'ready'];
    if (!busy.includes(this.#status.state)) autoUpdater.checkForUpdates();
    return this.#status;
  }

  // Closes the windows, quits, installs the new version and starts it again.
  install() {
    if (this.#status.state === 'ready') autoUpdater.quitAndInstall();
  }
}
