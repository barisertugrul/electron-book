# Chapter 14 — Getting Ready to Ship

The Stationery Shop app from Chapter 13, ready to distribute: installers for Windows, macOS and Linux, Electron fuses, optional code signing, publishing to GitHub Releases, automatic updates, error logs and release tests that check the package itself.

![Stationery Shop: new version downloaded](screenshot.png)

## Running

```bash
npm install
npm start
```

Tests:

```bash
npm test               # Unit tests (Vitest)
npm run test:e2e       # End-to-end tests (Playwright, unpackaged app)
npm run test:release   # Package; check the fuses, app.asar and start-up
```

Making installers and publishing:

```bash
npm run make           # For this operating system: out/make/
npm run publish        # A draft release on GitHub (needs GITHUB_TOKEN)
```

To use it with your own repository, change the repository name in `src/shared/release.js`. Automatic updates ([update.electronjs.org](https://update.electronjs.org)) need a public GitHub repository and published (non-draft) releases; on macOS the app must be signed.

## What changed since Chapter 13?

| File | Change |
| --- | --- |
| `forge.config.mjs` | Squirrel (Windows), DMG and ZIP (macOS), DEB (Linux) installers; fuses; signing settings from environment variables; GitHub publisher |
| `src/shared/release.js` | The app's GitHub repository (for publishing and updates) |
| `src/main/main.js` | Squirrel install commands (`electron-squirrel-startup`), start-up code inside `start()`, logs and the updater |
| `src/main/updater.js` | Automatic updates with `autoUpdater` |
| `src/main/logger.js` | Error logs with `electron-log`, `crashReporter` |
| `src/main/ipc.js`, `menu.js`, `src/preload.js` | Channels for version, updates and the log folder; two new Help menu items |
| `src/renderer/pages/Settings.jsx`, `App.jsx` | An "Application" card in Settings; a "new version downloaded" notice |
| `test/release/package.test.js` | Release tests: fuses, `app.asar` contents, the packaged app starting |
| `.github/workflows/release.yml` | Build, test and publish on Windows, macOS and Linux for `v*` tags |
| `assets/icon.ico`, `assets/icon.icns` | Windows and macOS icons |

## Code signing

Signing details are never written in the code; if they are not defined, the app is packaged unsigned.

- Windows: `WINDOWS_CERTIFICATE_FILE`, `WINDOWS_CERTIFICATE_PASSWORD`
- macOS: `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`

On GitHub Actions, add them on the repository's **Settings → Secrets and variables → Actions** page.

## npm packages used

- [`electron-squirrel-startup`](https://github.com/mongodb-js/electron-squirrel-startup): shortcuts during Windows installation
- [`electron-log`](https://github.com/megahertz/electron-log): error logs
- [`@electron-forge/maker-squirrel`](https://www.electronforge.io/config/makers/squirrel.windows), [`maker-dmg`](https://www.electronforge.io/config/makers/dmg), [`maker-zip`](https://www.electronforge.io/config/makers/zip), [`maker-deb`](https://www.electronforge.io/config/makers/deb): installers
- [`@electron-forge/plugin-fuses`](https://www.electronforge.io/config/plugins/fuses), [`@electron/fuses`](https://github.com/electron/fuses): fuses
- [`@electron-forge/publisher-github`](https://www.electronforge.io/config/publishers/github): publishing to GitHub
- [`@electron/asar`](https://github.com/electron/asar): reading the archive in the release test
- From Chapter 13: `react`, `vite`, `vitest`, `@playwright/test`
