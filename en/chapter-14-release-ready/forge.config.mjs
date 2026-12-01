// forge.config.mjs — Electron Forge settings: packaging, installers,
// fuses, code signing and publishing to GitHub (Chapter 14).
//
// "npm run package" only produces a runnable app folder (out/).
// "npm run make" builds installers from it (out/make/), and "npm run publish"
// uploads the installers to a draft release on GitHub.

import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerDMG } from '@electron-forge/maker-dmg';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { MakerZIP } from '@electron-forge/maker-zip';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { PublisherGitHub } from '@electron-forge/publisher-github';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

import { GITHUB_REPO } from './src/shared/release.js';

const env = process.env;

// Signing only kicks in when the secrets are defined (14.6). On your own
// computer you get an unsigned package; on GitHub Actions these variables
// come from the repository secrets.
const windowsSign = env.WINDOWS_CERTIFICATE_FILE
  ? { certificateFile: env.WINDOWS_CERTIFICATE_FILE, certificatePassword: env.WINDOWS_CERTIFICATE_PASSWORD }
  : undefined;
const macSign = env.APPLE_TEAM_ID
  ? {
      osxSign: {},
      osxNotarize: { appleId: env.APPLE_ID, appleIdPassword: env.APPLE_PASSWORD, teamId: env.APPLE_TEAM_ID },
    }
  : {};

export default {
  packagerConfig: {
    asar: true, // The app's files go into a single app.asar archive (14.3)
    icon: 'assets/icon', // Forge picks the extension: .ico (Windows), .icns (macOS)
    extraResource: ['assets/icon.png'], // Window icon goes next to app.asar, into resources/
    executableName: 'stationery-shop', // A file name without spaces: stationery-shop.exe
    appBundleId: 'com.example.stationeryshop',
    appCopyright: '© 2026 ERT Yazılım',
    windowsSign,
    ...macSign,
  },
  makers: [
    // Windows: a one-click Setup.exe plus the files for automatic updates
    new MakerSquirrel({
      name: 'stationery-shop',
      setupExe: 'StationeryShop-Setup.exe',
      setupIcon: 'assets/icon.ico',
      windowsSign,
    }),
    // macOS: a drag-and-drop .dmg and the .zip the updater uses
    new MakerDMG({ icon: 'assets/icon.icns' }),
    new MakerZIP({}, ['darwin']),
    // Linux (Debian, Ubuntu and friends): a .deb package
    new MakerDeb({
      options: {
        name: 'stationery-shop',
        productName: 'Stationery Shop',
        icon: 'assets/icon.png',
        categories: ['Office'],
      },
    }),
  ],
  publishers: [
    // Works with the GITHUB_TOKEN environment variable. The release starts
    // as a draft; you check the files and publish it yourself on GitHub.
    new PublisherGitHub({ repository: GITHUB_REPO, draft: true }),
  ],
  plugins: [
    new VitePlugin({
      build: [
        { entry: 'src/main/main.js', config: 'vite.main.config.mjs', target: 'main' },
        { entry: 'src/preload.js', config: 'vite.preload.config.mjs', target: 'preload' },
      ],
      renderer: [{ name: 'main_window', config: 'vite.renderer.config.mjs' }],
    }),
    // Fuses: permanently close, at build time, the doors Electron leaves
    // open that a packaged app does not need (14.5).
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
      // We load our pages from file:// addresses. If we turn this fuse off,
      // the app opens with a blank window (ERR_FILE_NOT_FOUND); see 14.5.
      [FuseV1Options.GrantFileProtocolExtraPrivileges]: true,
    }),
  ],
};
